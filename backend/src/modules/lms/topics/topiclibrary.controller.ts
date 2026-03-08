import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { TopicLibrary } from '../../../db/models/lms/TopicLibrary.js';

function normalizeCourseIds(value: unknown): Types.ObjectId[] {
  if (!value) return [];

  const toObjectIds = (items: unknown[]): Types.ObjectId[] => {
    return items
      .map((item) => {
        if (typeof item !== 'string') return null;
        if (!Types.ObjectId.isValid(item)) return null;
        return new Types.ObjectId(item);
      })
      .filter((item): item is Types.ObjectId => item !== null);
  };

  if (Array.isArray(value)) {
    return toObjectIds(value);
  }

  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value) as unknown;
      if (Array.isArray(parsed)) {
        return toObjectIds(parsed);
      }
    } catch {
      if (Types.ObjectId.isValid(value)) {
        return [new Types.ObjectId(value)];
      }
    }
  }

  return [];
}

type TopicPayload = {
  title: string;
  content: string;
  aiSummary?: string;
  courseIds: Types.ObjectId[];
  audio?: string;
};

function normalizePayload(body: Request['body']): TopicPayload {
  return {
    title: typeof body.title === 'string' ? body.title : '',
    content: typeof body.content === 'string' ? body.content : '',
    aiSummary: typeof body.aiSummary === 'string' ? body.aiSummary : undefined,
    courseIds: normalizeCourseIds(body.courseIds),
  };
}

export class TopicLibraryController {
  static async list(req: Request, res: Response) {
    try {
      const { courseId } = req.query;
      const filter: Record<string, unknown> = {};

      if (typeof courseId === 'string' && Types.ObjectId.isValid(courseId)) {
        filter.courseIds = { $in: [new Types.ObjectId(courseId)] };
      }

      const items = await TopicLibrary.find(filter)
        .populate('courseIds', 'title')
        .sort({ createdAt: -1 });

      res.json(items);
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to fetch topics', error: error.message });
    }
  }

  static async getById(req: Request, res: Response) {
    try {
      const item = await TopicLibrary.findById(req.params.id).populate('courseIds', 'title');

      if (!item) {
        return res.status(404).json({ msg: 'Not found' });
      }

      res.json(item);
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to fetch topic', error: error.message });
    }
  }

  static async create(req: Request, res: Response) {
    try {
      const data = normalizePayload(req.body);

      if (req.file) {
        data.audio = `/uploads/audios/${req.file.filename}`;
      }

      const created = await TopicLibrary.create(data);
      const topic = await TopicLibrary.findById(created._id).populate('courseIds', 'title');

      res.status(201).json(topic);
    } catch (error: any) {
      res.status(400).json({ message: 'Failed to create topic', error: error.message });
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const data = normalizePayload(req.body) as Record<string, unknown>;

      if (req.file) {
        data.audio = `/uploads/audios/${req.file.filename}`;
      }

      const topic = await TopicLibrary.findByIdAndUpdate(req.params.id, data, {
        new: true,
        runValidators: true,
      }).populate('courseIds', 'title');

      if (!topic) {
        return res.status(404).json({ msg: 'Not found' });
      }

      res.json(topic);
    } catch (error: any) {
      res.status(400).json({ message: 'Failed to update topic', error: error.message });
    }
  }

  static async remove(req: Request, res: Response) {
    try {
      const topic = await TopicLibrary.findByIdAndDelete(req.params.id);

      if (!topic) {
        return res.status(404).json({ msg: 'Not found' });
      }

      res.json({ msg: 'Deleted' });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to delete topic', error: error.message });
    }
  }

  static async bulkImport(req: Request, res: Response) {
    try {
      const payload = req.body;
      const topics = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.topics)
          ? payload.topics
          : null;

      if (!topics || topics.length === 0) {
        return res.status(400).json({ msg: 'No topics to import.' });
      }

      const created = [];

      for (const item of topics) {
        if (!item || typeof item.title !== 'string' || !item.title.trim()) continue;

        const topic = await TopicLibrary.create({
          title: item.title,
          content: typeof item.content === 'string' ? item.content : '',
          aiSummary: typeof item.aiSummary === 'string' ? item.aiSummary : undefined,
          courseIds: normalizeCourseIds(item.courseIds),
        });

        created.push(topic);
      }

      res.json({ imported: created.length, topics: created });
    } catch (error: any) {
      res.status(400).json({ msg: 'Bulk import failed', error: error.message });
    }
  }
}
