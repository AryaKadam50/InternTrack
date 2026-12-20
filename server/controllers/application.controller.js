import mongoose from 'mongoose';
import Application, { APPLICATION_STATUSES } from '../models/application.model.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseValidDate = (value, fieldName) => {
  if (value === undefined) return { provided: false };
  if (value === null || value === '') return { provided: true, value: null };

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return { error: `${fieldName} must be a valid date.` };
  }
  return { provided: true, value: parsed };
};

const findOwnedApplication = async (id, userId, res) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({
      success: false,
      message: 'Invalid application ID.',
    });
    return null;
  }

  const application = await Application.findById(id);
  if (!application) {
    res.status(404).json({
      success: false,
      message: 'Application not found.',
    });
    return null;
  }

  if (application.user.toString() !== userId.toString()) {
    res.status(403).json({
      success: false,
      message: 'You are not authorized to access this application.',
    });
    return null;
  }

  return application;
};

/**
 * Create a new internship application for the authenticated user.
 * POST /api/applications
 */
export const createApplication = async (req, res, next) => {
  try {
    const { company, role, status, applicationDate, interviewDate, notes } = req.body || {};

    if (
      typeof company !== 'string' ||
      !company.trim() ||
      typeof role !== 'string' ||
      !role.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Company and role are required.',
      });
    }

    if (status !== undefined && !APPLICATION_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed values: ${APPLICATION_STATUSES.join(', ')}.`,
      });
    }

    const appDateResult = parseValidDate(applicationDate, 'applicationDate');
    if (appDateResult.error) {
      return res.status(400).json({ success: false, message: appDateResult.error });
    }

    const interviewDateResult = parseValidDate(interviewDate, 'interviewDate');
    if (interviewDateResult.error) {
      return res.status(400).json({ success: false, message: interviewDateResult.error });
    }

    if (notes !== undefined && typeof notes !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Notes must be a string.',
      });
    }

    const payload = {
      company: company.trim(),
      role: role.trim(),
      user: req.user._id,
    };

    if (status !== undefined) payload.status = status;
    if (appDateResult.provided && appDateResult.value !== null) {
      payload.applicationDate = appDateResult.value;
    }
    if (interviewDateResult.provided && interviewDateResult.value !== null) {
      payload.interviewDate = interviewDateResult.value;
    }
    if (notes !== undefined) payload.notes = notes.trim();

    const application = await Application.create(payload);

    return res.status(201).json({
      success: true,
      message: 'Application created successfully.',
      application,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstMessage = Object.values(error.errors)[0]?.message || 'Validation failed.';
      return res.status(400).json({ success: false, message: firstMessage });
    }
    next(error);
  }
};

/**
 * Get all applications belonging to the authenticated user, with optional
 * status filtering and company/role search.
 * GET /api/applications
 */
export const getApplications = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const filter = { user: req.user._id };

    if (status !== undefined && status !== '') {
      if (!APPLICATION_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status filter. Allowed values: ${APPLICATION_STATUSES.join(', ')}.`,
        });
      }
      filter.status = status;
    }

    if (typeof search === 'string' && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ company: regex }, { role: regex }];
    }

    const applications = await Application.find(filter).sort({
      applicationDate: -1,
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: applications.length,
      applications,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get a single application belonging to the authenticated user.
 * GET /api/applications/:id
 */
export const getApplicationById = async (req, res, next) => {
  try {
    const application = await findOwnedApplication(req.params.id, req.user._id, res);
    if (!application) return;

    return res.status(200).json({
      success: true,
      application,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update an application belonging to the authenticated user.
 * PUT /api/applications/:id
 */
export const updateApplication = async (req, res, next) => {
  try {
    const application = await findOwnedApplication(req.params.id, req.user._id, res);
    if (!application) return;

    const { company, role, status, applicationDate, interviewDate, notes } = req.body || {};

    if (company !== undefined) {
      if (typeof company !== 'string' || !company.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Company must be a non-empty string.',
        });
      }
      application.company = company.trim();
    }

    if (role !== undefined) {
      if (typeof role !== 'string' || !role.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Role must be a non-empty string.',
        });
      }
      application.role = role.trim();
    }

    if (status !== undefined) {
      if (!APPLICATION_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status. Allowed values: ${APPLICATION_STATUSES.join(', ')}.`,
        });
      }
      application.status = status;
    }

    const appDateResult = parseValidDate(applicationDate, 'applicationDate');
    if (appDateResult.error) {
      return res.status(400).json({ success: false, message: appDateResult.error });
    }
    if (appDateResult.provided) {
      if (appDateResult.value === null) {
        return res.status(400).json({
          success: false,
          message: 'applicationDate cannot be null.',
        });
      }
      application.applicationDate = appDateResult.value;
    }

    const interviewDateResult = parseValidDate(interviewDate, 'interviewDate');
    if (interviewDateResult.error) {
      return res.status(400).json({ success: false, message: interviewDateResult.error });
    }
    if (interviewDateResult.provided) {
      application.interviewDate = interviewDateResult.value ?? undefined;
    }

    if (notes !== undefined) {
      if (typeof notes !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Notes must be a string.',
        });
      }
      application.notes = notes.trim();
    }

    await application.save();

    return res.status(200).json({
      success: true,
      message: 'Application updated successfully.',
      application,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstMessage = Object.values(error.errors)[0]?.message || 'Validation failed.';
      return res.status(400).json({ success: false, message: firstMessage });
    }
    next(error);
  }
};

/**
 * Delete an application belonging to the authenticated user.
 * DELETE /api/applications/:id
 */
export const deleteApplication = async (req, res, next) => {
  try {
    const application = await findOwnedApplication(req.params.id, req.user._id, res);
    if (!application) return;

    await application.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Application deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};
