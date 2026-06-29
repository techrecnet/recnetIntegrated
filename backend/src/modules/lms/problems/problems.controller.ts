import { Request, Response } from 'express';
import { CodingProblem } from '../../../db/models/lms/CodingProblem.js';

export class CodingProblemController {
  static async getAll(_req: Request, res: Response) {
    try {
      const problems = await CodingProblem.find().sort({ createdAt: -1 });
      res.json(problems);
    } catch (error: any) {
      res.status(500).json({ success: false, message: 'Failed to fetch problems', error: error.message });
    }
  }

  static async getById(req: Request, res: Response) {
    try {
      const problem = await CodingProblem.findById(req.params.id);
      if (!problem) return res.status(404).json({ success: false, message: 'Problem not found' });
      res.json(problem);
    } catch (error: any) {
      res.status(500).json({ success: false, message: 'Failed to fetch problem', error: error.message });
    }
  }

  static async create(req: Request, res: Response) {
    try {
      const problem = await CodingProblem.create(req.body);
      res.status(201).json(problem);
    } catch (error: any) {
      res.status(400).json({ success: false, message: 'Failed to create problem', error: error.message });
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const problem = await CodingProblem.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
      if (!problem) return res.status(404).json({ success: false, message: 'Problem not found' });
      res.json(problem);
    } catch (error: any) {
      res.status(400).json({ success: false, message: 'Failed to update problem', error: error.message });
    }
  }

  static async delete(req: Request, res: Response) {
    try {
      const problem = await CodingProblem.findByIdAndDelete(req.params.id);
      if (!problem) return res.status(404).json({ success: false, message: 'Problem not found' });
      res.json({ success: true, message: 'Problem deleted successfully' });
    } catch (error: any) {
      res.status(500).json({ success: false, message: 'Failed to delete problem', error: error.message });
    }
  }
}
