import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditAction } from './audit.constants';
import { AuditResource } from './audit.resources';
import { AuditStatus, Prisma } from '@prisma/client';

// Service pour gérer la journalisation des actions (audit)
@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  /**
   * Enregistre une entrée dans le journal d'audit
   *
   * @param params Objet contenant les informations de l'audit :
   *  - userId : identifiant utilisateur (optionnel, 'SYSTEM' par défaut)
   *  - action : action auditée (ex: création, modification, suppression)
   *  - resourceType : type de ressource auditée (ex: SAVING)
   *  - status : état du résultat (ex: SUCCESS, FAILURE)
   *  - oldState : ancien état de la ressource (optionnel)
   *  - newState : nouvel état de la ressource (optionnel)
   *  - ipAddress : adresse IP à associer (optionnel)
   *  - comment : commentaire associé (optionnel)
   * @param tx Optionnel, transaction Prisma pour intégrer ce log dans une transaction existante
   */
  async log(
    params: {
      userId?: string;
      action: AuditAction;
      resourceType: AuditResource;
      status: AuditStatus;
      oldState?: any;
      newState?: any;
      ipAddress?: string;
      comment?: string;
    },
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    // Utiliser la transaction fournie ou la connexion Prisma normale
    const client = tx ?? this.prisma;

    // Création d'une entrée dans la table auditLog
    await client.auditLog.create({
      data: {
        // Par défaut, userId = 'SYSTEM' si non fourni
        userId: params.userId ?? 'SYSTEM',
        action: params.action,
        resourceType: params.resourceType,
        status: params.status,
        oldState: params.oldState ?? null,
        newState: params.newState ?? null,
        ipAddress: params.ipAddress ?? 'unknown',
        comment: params.comment,
      },
    });
  }
}
