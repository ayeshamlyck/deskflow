const { z } = require('zod');
const ticketService = require('../services/ticket.service');

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid id');

const createTicketSchema = z.object({
  title: z.string().trim().min(3),
  description: z.string().trim().min(3),
  priority: z.enum(['low', 'medium', 'high']).optional(),
});

const updateTicketSchema = z
  .object({
    title: z.string().trim().min(3),
    description: z.string().trim().min(3),
    priority: z.enum(['low', 'medium', 'high']),
    status: z.enum(['open', 'in_progress', 'resolved', 'closed']),
    assigneeId: objectId.nullable(),
  })
  .partial()
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one field is required',
  });

const listQuerySchema = z.object({
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  assignee: objectId.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

const commentSchema = z.object({
  body: z.string().trim().min(1),
});

async function create(req, res) {
  const ticket = await ticketService.createTicket(req.user, req.body);
  res.status(201).json(ticket);
}

async function list(req, res) {
  const result = await ticketService.listTickets(req.user, req.validatedQuery);
  res.status(200).json(result);
}

async function get(req, res) {
  const ticket = await ticketService.getTicket(req.user, req.params.id);
  res.status(200).json(ticket);
}

async function update(req, res) {
  const ticket = await ticketService.updateTicket(req.user, req.params.id, req.body);
  res.status(200).json(ticket);
}

async function remove(req, res) {
  await ticketService.deleteTicket(req.user, req.params.id);
  res.status(204).send();
}

async function addComment(req, res) {
  const comment = await ticketService.addComment(req.user, req.params.id, req.body);
  res.status(201).json(comment);
}

async function listComments(req, res) {
  const result = await ticketService.listComments(req.user, req.params.id);
  res.status(200).json(result);
}

module.exports = {
  createTicketSchema,
  updateTicketSchema,
  listQuerySchema,
  commentSchema,
  create,
  list,
  get,
  update,
  remove,
  addComment,
  listComments,
};