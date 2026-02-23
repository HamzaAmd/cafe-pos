import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TablesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.table.findMany({
      where: { active: true },
      orderBy: [{ area: 'asc' }, { name: 'asc' }],
    });
  }
}
