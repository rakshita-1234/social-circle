import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { localDb, isConnectedToMongo } from '../db.js';
import Event from '../models/Event.js';

const generateId = () => Math.random().toString(36).substring(2, 15);

export const createEvent = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { title, description, bannerUrl, privacy, date, time, location, meetingLink } = req.body;
    if (!title || !date || !time || !location) {
      res.status(400).json({ error: 'Title, date, time, and location are required' });
      return;
    }

    const host = req.user!;
    const newEventData = {
      id: generateId(),
      title,
      description: description || '',
      bannerUrl: bannerUrl || 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80',
      privacy: privacy || 'public',
      date,
      time,
      location,
      meetingLink: meetingLink || '',
      hostId: host.id,
      hostName: host.name,
      hostAvatar: host.avatarUrl,
      going: [host.id],
      interested: [],
      notGoing: [],
      invites: [],
      gallery: [],
      chat: [],
      createdAt: new Date()
    };

    if (isConnectedToMongo) {
      const dbEvent = new Event(newEventData);
      await dbEvent.save();
      newEventData.id = dbEvent._id.toString();
    }

    localDb.events.push(newEventData);
    localDb.save();

    res.status(201).json({ message: 'Event created successfully', event: newEventData });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to create event' });
  }
};

export const getEvents = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { search } = req.query;
    let list = [...localDb.events];

    if (search) {
      const term = String(search).toLowerCase();
      list = list.filter(e => e.title.toLowerCase().includes(term) || e.description.toLowerCase().includes(term) || e.location.toLowerCase().includes(term));
    }

    res.json({ events: list });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to retrieve events' });
  }
};

export const getEventById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const event = localDb.events.find(e => e.id === id);
    if (!event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }
    res.json({ event });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to retrieve event details' });
  }
};

export const handleRsvp = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { rsvp } = req.body; // 'going' | 'interested' | 'notGoing' | 'none'
    const currentUser = req.user!;

    if (!rsvp) {
      res.status(400).json({ error: 'RSVP status is required' });
      return;
    }

    const eventIndex = localDb.events.findIndex(e => e.id === id);
    if (eventIndex === -1) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    const event = localDb.events[eventIndex];

    // Remove user from all lists
    event.going = (event.going || []).filter((uid: string) => uid !== currentUser.id);
    event.interested = (event.interested || []).filter((uid: string) => uid !== currentUser.id);
    event.notGoing = (event.notGoing || []).filter((uid: string) => uid !== currentUser.id);

    if (rsvp === 'going') event.going.push(currentUser.id);
    else if (rsvp === 'interested') event.interested.push(currentUser.id);
    else if (rsvp === 'notGoing') event.notGoing.push(currentUser.id);

    if (isConnectedToMongo) {
      await Event.updateOne({ id }, { $set: { going: event.going, interested: event.interested, notGoing: event.notGoing } });
    }

    localDb.events[eventIndex] = event;
    localDb.save();

    res.json({ message: 'RSVP registered successfully', event });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update RSVP status' });
  }
};

export const inviteToEvent = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { userId } = req.body;

    if (!userId) {
      res.status(400).json({ error: 'User ID is required' });
      return;
    }

    const eventIndex = localDb.events.findIndex(e => e.id === id);
    if (eventIndex === -1) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    const event = localDb.events[eventIndex];
    if (!event.invites) event.invites = [];

    if (event.invites.includes(userId)) {
      res.status(400).json({ error: 'User is already invited' });
      return;
    }

    event.invites.push(userId);

    if (isConnectedToMongo) {
      await Event.updateOne({ id }, { $push: { invites: userId } });
    }

    localDb.events[eventIndex] = event;
    localDb.save();

    res.json({ message: 'User invited to event successfully', event });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to invite friend' });
  }
};

export const uploadToGallery = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { imageUrl } = req.body;

    if (!imageUrl) {
      res.status(400).json({ error: 'Image URL or base64 is required' });
      return;
    }

    const eventIndex = localDb.events.findIndex(e => e.id === id);
    if (eventIndex === -1) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    const event = localDb.events[eventIndex];
    if (!event.gallery) event.gallery = [];

    event.gallery.push(imageUrl);

    if (isConnectedToMongo) {
      await Event.updateOne({ id }, { $push: { gallery: imageUrl } });
    }

    localDb.events[eventIndex] = event;
    localDb.save();

    res.json({ message: 'Image uploaded to event gallery', event });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to upload photo' });
  }
};

export const sendEventChatMessage = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const currentUser = req.user!;

    if (!content) {
      res.status(400).json({ error: 'Message content is required' });
      return;
    }

    const eventIndex = localDb.events.findIndex(e => e.id === id);
    if (eventIndex === -1) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    const event = localDb.events[eventIndex];
    if (!event.chat) event.chat = [];

    const newMsg = {
      id: generateId(),
      userId: currentUser.id,
      username: currentUser.username,
      userAvatar: currentUser.avatarUrl,
      content,
      createdAt: new Date().toISOString()
    };

    event.chat.push(newMsg);

    if (isConnectedToMongo) {
      await Event.updateOne({ id }, { $push: { chat: newMsg } });
    }

    localDb.events[eventIndex] = event;
    localDb.save();

    res.status(201).json({ message: 'Message sent', chatMessage: newMsg });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to send event chat message' });
  }
};
