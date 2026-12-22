import { Global, Module } from "@nestjs/common";
import { PrismaService } from "./prisma.service";

// Global, бо база потрібна всюди. Інші модулі так робити не варто
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
