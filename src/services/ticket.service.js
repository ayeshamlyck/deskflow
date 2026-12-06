const mongoose = require('mongoose');
const Ticket = require('../models/ticket.model');
const Comment = require('../models/comment.model');
const User = require('../models/user.model');
const { nextSequence } = require('../models/counter.model');
const AppError = require('../utils/AppError');

// The only allowed status moves
const TRANSITIONS = {
  open: ['in_progress'],
  in_progress: ['resolved'],
  resolved: ['closed'],
  closed: [],
};

function notFound() {
  return new AppError(404, 'NOT_FOUND', 'Ticket not found');
}

function toPublic(t) {
  return {
    id: t._id,
    number: t.number,
    title: t.title,
    description: t.description,
    priority: t.priority,
    status: t.status,
    assigneeId: t.assigneeId,
    createdBy: t.createdBy,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
  };
}

function commentToPublic(c) {
  return {
    id: c._id,
    ticketId: c.ticketId,
    authorId: c.authorId,
    body: c.body,
    createdAt: c.createdAt,
  };
}

// Finds a ticket the caller is allowed to see.
// The tenant filter is added automatically by the plugin; here we add the ownership check.
async function findAccessible(user, id) {
  if (!mongoose.isValidObjectId(id)) throw notFound();
  const filter = { _id: id };
  if (user.role === 'customer') filter.createdBy = user.id;
  const ticket = await Ticket.findOne(filter);
  if (!ticket) throw notFound();
  return ticket;
}

async function createTicket(user, { title, description, priority }) {
  const number = await nextSequence(`ticket:${user.tenantId}`);
  const ticket = await Ticket.create({
    number,
    title,
    description,
    priority,
    createdBy: user.id,
  });
  return toPublic(ticket);
}

async function listTickets(user, { status, priority, assignee, page, limit }) {
  const filter = {};
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (assignee) filter.assigneeId = assignee;
  if (user.role === 'customer') filter.createdBy = user.id;

  const [items, total] = await Promise.all([
    Ticket.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Ticket.countDocuments(filter),
  ]);

  return { items: items.map(toPublic), page, limit, total };
}

async function getTicket(user, id) {
  const ticket = await findAccessible(user, id);
  return toPublic(ticket);
}

async function updateTicket(user, id, changes) {
  const ticket = await findAccessible(user, id);

  if (changes.status !== undefined && changes.status !== ticket.status) {
    const allowed = TRANSITIONS[ticket.status];
    if (!allowed.includes(changes.status)) {
      throw new AppError(
        409,
        'INVALID_STATUS_TRANSITION',
        `Cannot change status from ${ticket.status} to ${changes.status}`
      );
    }
    ticket.status = changes.status;
  }

  if (changes.assigneeId !== undefined) {
    if (changes.assigneeId === null) {
      ticket.assigneeId = null;
    } else {
      const assignee = await User.findOne({
        _id: changes.assigneeId,
        tenantId: user.tenantId,
        role: { $in: ['agent', 'admin'] },
      });
      if (!assignee) {
        throw new AppError(400, 'INVALID_ASSIGNEE', 'Assignee must be an agent or admin of this company');
      }
      ticket.assigneeId = assignee._id;
    }
  }

  if (changes.title !== undefined) ticket.title = changes.title;
  if (changes.description !== undefined) ticket.description = changes.description;
  if (changes.priority !== undefined) ticket.priority = changes.priority;

  await ticket.save();
  return toPublic(ticket);
}

async function deleteTicket(user, id) {
  const ticket = await findAccessible(user, id);
  await Ticket.deleteOne({ _id: ticket._id });
  await Comment.deleteMany({ ticketId: ticket._id });
}

async function addComment(user, ticketId, { body }) {
  const ticket = await findAccessible(user, ticketId);
  const comment = await Comment.create({
    ticketId: ticket._id,
    authorId: user.id,
    body,
  });
  return commentToPublic(comment);
}

async function listComments(user, ticketId) {
  const ticket = await findAccessible(user, ticketId);
  const comments = await Comment.find({ ticketId: ticket._id }).sort({ createdAt: 1 });
  return { items: comments.map(commentToPublic) };
}

module.exports = {
  createTicket,
  listTickets,
  getTicket,
  updateTicket,
  deleteTicket,
  addComment,
  listComments,
};