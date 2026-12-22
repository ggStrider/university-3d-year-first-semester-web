import { Injectable } from "@nestjs/common";
import type { CreateEventBody, Event, UpdateEventBody } from "@eventhub/contracts";
import type { AuthUser } from "../auth/auth.types";
import { EventNotFound } from "../common/problem/domain-errors";
import { OrganizerRepository } from "./organizer.repository";
import { scopeFor } from "./owner-scope";

@Injectable()
export class OrganizerService {
  constructor(private readonly _repo: OrganizerRepository) {}

  list(user: AuthUser): Promise<Event[]> {
    return this._repo.list(scopeFor(user));
  }

  async getOne(user: AuthUser, eventId: string): Promise<Event> {
    const event = await this._repo.byId(eventId, scopeFor(user));
    // "немає" і "чужа" - та сама відповідь
    if (!event) throw new EventNotFound(eventId);

    return event;
  }

  create(user: AuthUser, body: CreateEventBody): Promise<Event> {
    const { startsAt, endsAt, ...rest } = body;

    return this._repo.create({
      ...rest,
      startsAt: new Date(startsAt),
      endsAt: endsAt ? new Date(endsAt) : null,
      // власник лише з токена, ніколи з тіла запиту
      organizerId: user.id,
    });
  }

  async update(user: AuthUser, eventId: string, body: UpdateEventBody): Promise<Event> {
    const { startsAt, endsAt, ...rest } = body;

    const count = await this._repo.update(eventId, scopeFor(user), {
      ...rest,
      ...(startsAt ? { startsAt: new Date(startsAt) } : {}),
      // null стирає дату кінця, undefined лишає як було
      ...(endsAt !== undefined ? { endsAt: endsAt ? new Date(endsAt) : null } : {}),
    });

    if (count === 0) throw new EventNotFound(eventId);

    return this.getOne(user, eventId);
  }
}
