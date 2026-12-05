import type { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';

export const auditLogRepository = {
  create(data: {
    userId?: string | null;
    action: string;
    entityType: string;
    entityId?: string | null;
    ipAddress?: string | null;
    userAgent?: string | null;
    metadata?: Prisma.InputJsonValue;
  }) {
    return prisma.auditLog.create({
      data: {
        userId: data.userId ?? null,
        action: data.action,
        entityType: data.entityType,
        entityId: data.entityId ?? null,
        ipAddress: data.ipAddress ?? null,
        userAgent: data.userAgent ?? null,
        ...(data.metadata !== undefined ? { metadata: data.metadata } : {}),
      },
    });
  },

  async findManyAdmin(params: {
    page: number;
    limit: number;
    action?: string;
    entityType?: string;
    userId?: string;
  }) {
    const where: Prisma.AuditLogWhereInput = {
      ...(params.action ? { action: { contains: params.action, mode: 'insensitive' } } : {}),
      ...(params.entityType
        ? { entityType: { contains: params.entityType, mode: 'insensitive' } }
        : {}),
      ...(params.userId ? { userId: params.userId } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        skip: (params.page - 1) * params.limit,
        take: params.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              role: true,
            },
          },
        },
      }),
      prisma.auditLog.count({ where }),
    ]);

    return { items, total };
  },
};
