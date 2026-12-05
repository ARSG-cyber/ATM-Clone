import type { Prisma } from '@prisma/client';
import { NotFoundError } from '../errors/AppError.js';
import { auditLogRepository } from '../repositories/auditLogRepository.js';
import { userRepository } from '../repositories/userRepository.js';
import type { RequestMetadata } from '../types/index.js';

export const customerService = {
  async getProfile(userId: string) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('Customer not found');
    }
    return user;
  },

  async updateProfile(
    userId: string,
    data: {
      firstName?: string;
      lastName?: string;
      phoneNumber?: string | null;
    },
    metadata: RequestMetadata,
  ) {
    const updated = await userRepository.updateById(userId, data);

    await auditLogRepository.create({
      userId,
      action: 'CUSTOMER_PROFILE_UPDATED',
      entityType: 'USER',
      entityId: userId,
      ipAddress: metadata.ipAddress,
      userAgent: metadata.userAgent,
      metadata: {
        updatedFields: Object.keys(data),
      } satisfies Prisma.InputJsonValue,
    });

    return updated;
  },
};
