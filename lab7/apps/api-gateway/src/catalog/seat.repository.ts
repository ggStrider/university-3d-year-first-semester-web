import { Injectable } from "@nestjs/common";
import type { Seat } from "@eventhub/contracts";
import { isSeatAvailable } from "../common/seats/seat-availability";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class SeatRepository {
  constructor(private readonly _prisma: PrismaService) {}

  async ofEvent(eventId: string): Promise<Seat[]> {
    const rows = await this._prisma.seat.findMany({ where: { eventId } });
    // один "зараз" на всю карту
    const now = new Date();

    return (
      rows
        // rowLabel - рядок, і без numeric ряд "10" став би перед "2"
        .sort(
          (a, b) =>
            a.rowLabel.localeCompare(b.rowLabel, "uk", { numeric: true }) || a.number - b.number,
        )
        .map((row) => ({
          id: row.id,
          rowLabel: row.rowLabel,
          number: row.number,
          price: { amount: row.priceCents, currency: "UAH" },
          // HELD і SOLD назовні не віддаємо: лише можна чи ні
          available: isSeatAvailable(row, now),
        }))
    );
  }
}
