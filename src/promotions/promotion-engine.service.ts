import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Promotion } from '@prisma/client';

@Injectable()
export class PromotionEngineService {
  constructor(private readonly prisma: PrismaService) {}

  isActive(promo: Promotion): boolean {
    const now = new Date();
    return promo.isActive && promo.startDate <= now && promo.endDate >= now;
  }

  async applyPromotions<T extends { id: string; price: number }>(
    items: T[],
    targetType: 'SUBSCRIPTION' | 'SEMI_SUBSCRIPTION',
  ): Promise<(T & { promotion: Promotion | null; effectiveValue: number })[]> {
    const promos = await this.prisma.promotion.findMany({
      where: { targetType },
    });

    return items.map((item) => {
      const promo = promos.find(
        (p) => p.targetId === item.id && this.isActive(p),
      );
      return {
        ...item,
        promotion: promo || null,
        effectiveValue: promo ? promo.newValue : item.price, // Float compatible
      };
    });
  }

  async applyPromotionToItem<T extends { id: string; price: number }>(
    item: T,
    targetType: 'SUBSCRIPTION' | 'SEMI_SUBSCRIPTION',
  ): Promise<T & { promotion: Promotion | null; effectiveValue: number }> {
    const promos = await this.prisma.promotion.findMany({
      where: { targetType, targetId: item.id },
    });

    const promo = promos.find(this.isActive.bind(this));
    return {
      ...item,
      promotion: promo || null,
      effectiveValue: promo ? promo.newValue : item.price,
    };
  }
}
