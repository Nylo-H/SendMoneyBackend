// backend/src/campay/campay.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import { lastValueFrom } from 'rxjs';
import * as crypto from 'crypto';

@Injectable()
export class CampayService {
  private readonly logger = new Logger(CampayService.name);
  private readonly baseUrl: string;
  private readonly permanentToken: string;
  private readonly webhookKey: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.logger.log('🚀 Initialisation du service Campay...');
    this.baseUrl = this.configService.get<string>('CAMPAY_BASE_URL', 'https://demo.campay.net/api');
    this.permanentToken = this.configService.get<string>('CAMPAY_PERMANENT_TOKEN', '');
    this.webhookKey = this.configService.get<string>('CAMPAY_WEBHOOK_KEY', '');

    this.logger.log(`ℹ️ Base URL configurée : ${this.baseUrl}`);
    this.logger.log(`ℹ️ Permanent Token chargé : ${this.permanentToken ? '✅ Oui' : '❌ Non'}`);
    this.logger.log(`ℹ️ Webhook Key chargée : ${this.webhookKey ? '✅ Oui' : '❌ Non'}`);

    if (!this.permanentToken) {
      this.logger.error('❌ CAMPAY_PERMANENT_TOKEN est manquant. Les requêtes Campay risquent d’échouer.');
    }
    if (!this.webhookKey) {
      this.logger.warn('⚠️ CAMPAY_WEBHOOK_KEY est manquant. La validation de signature des webhooks sera désactivée.');
    }

    this.logger.log('✅ Service Campay initialisé avec succès.');
  }

  /**
   * @desc Déclenche une demande de paiement (collect).
   * @param amount Le montant à collecter.
   * @param phoneNumber Le numéro de téléphone du client.
   * @param description Une description pour la transaction.
   * @returns La réponse de l'API Campay et la référence externe.
   */
  async requestPayment(
    amount: number,
    phoneNumber: string,
    description: string,
  ): Promise<{ campayResponse: any; externalReference: string }> {
    this.logger.log('🔔 Méthode requestPayment appelée...');
    this.logger.log(`➡️ Paramètres reçus : montant=${amount}, téléphone=${phoneNumber}, description="${description}"`);

    const externalReference = uuidv4();
    this.logger.log(`🆔 Référence externe générée : ${externalReference}`);

    try {
      this.logger.log('📡 Envoi de la requête HTTP vers l’API Campay...');
      const response = await lastValueFrom(
        this.httpService.post(
          `${this.baseUrl}/collect/`,
          {
            amount: amount.toString(),
            currency: 'XAF',
            from: phoneNumber,
            description: description,
            external_reference: externalReference,
          },
          {
            headers: {
              Authorization: `Token ${this.permanentToken}`,
              'Content-Type': 'application/json',
            },
          },
        ),
      );

      this.logger.log('📥 Réponse reçue de l’API Campay.');

      if (!response || !response.data) {
        this.logger.error('❌ Aucune donnée reçue dans la réponse de l’API Campay.');
        throw new Error('Pas de données dans la réponse de Campay.');
      }

      this.logger.log('✅ Paiement déclenché avec succès via Campay.');
      this.logger.log(`📊 Données de la réponse Campay : ${JSON.stringify(response.data)}`);

      return { campayResponse: response.data, externalReference: externalReference };
    } catch (error) {
      this.logger.error(
        `💥 Erreur lors de la requête de paiement Campay : ${error.response?.data?.message || error.message}`,
        error.stack,
      );
      throw new Error(`Échec de la demande de paiement Campay : ${error.response?.data?.message || error.message}`);
    } finally {
      this.logger.log('🔚 Fin de la méthode requestPayment.');
    }
  }

  /**
   * @desc Déclenche une demande de retrait (withdraw).
   * @param amount Le montant à retirer.
   * @param phoneNumber Le numéro de téléphone du client.
   * @param description Une description pour la transaction.
   * @returns La réponse de l'API Campay et la référence externe.
   */
  async withdrawFunds(
    amount: number,
    phoneNumber: string,
    description: string,
  ): Promise<{ campayResponse: any; externalReference: string }> {
    this.logger.log('🔔 Méthode withdrawFunds appelée...');
    this.logger.log(`➡️ Paramètres reçus : montant=${amount}, téléphone=${phoneNumber}, description="${description}"`);

    const externalReference = uuidv4();
    this.logger.log(`🆔 Référence externe générée : ${externalReference}`);

    try {
      this.logger.log('📡 Envoi de la requête HTTP vers l’API Campay...');
      const response = await lastValueFrom(
        this.httpService.post(
          `${this.baseUrl}/withdraw/`,
          {
            amount: amount.toString(),
            currency: 'XAF',
            to: phoneNumber,
            description: description,
            external_reference: externalReference,
          },
          {
            headers: {
              Authorization: `Token ${this.permanentToken}`,
              'Content-Type': 'application/json',
            },
          },
        ),
      );

      this.logger.log('📥 Réponse reçue de l’API Campay.');
      if (!response || !response.data) {
        this.logger.error('❌ Aucune donnée reçue dans la réponse de l’API Campay.');
        throw new Error('Pas de données dans la réponse de Campay.');
      }
      this.logger.log('✅ Retrait déclenché avec succès via Campay.');
      this.logger.log(`📊 Données de la réponse Campay : ${JSON.stringify(response.data)}`);

      return { campayResponse: response.data, externalReference: externalReference };
    } catch (error) {
      this.logger.error(
        `💥 Erreur lors de la requête de retrait Campay : ${error.response?.data?.message || error.message}`,
        error.stack,
      );
      throw new Error(`Échec de la demande de retrait Campay : ${error.response?.data?.message || error.message}`);
    } finally {
      this.logger.log('🔚 Fin de la méthode withdrawFunds.');
    }
  }

  /**
   * @desc Déclenche une demande de transfert d'argent.
   * @param toPhoneNumber Le numéro de téléphone de destination.
   * @param amount Le montant à transférer.
   * @param description Une description pour la transaction.
   * @returns La réponse de l'API Campay et la référence externe.
   */
  async transferFunds(
    toPhoneNumber: string,
    amount: number,
    description: string,
  ): Promise<{ campayResponse: any; externalReference: string }> {
    this.logger.log('🔔 Méthode transferFunds appelée...');
    this.logger.debug(`➡️ Paramètres : montant=${amount}, destination=${toPhoneNumber}, description="${description}"`);

    const externalReference = uuidv4();
    this.logger.debug(`🆔 Référence externe générée : ${externalReference}`);

    try {
      this.logger.log('📡 Envoi requête Campay (transfer)...');
      const response = await lastValueFrom(
        this.httpService.post(
          `${this.baseUrl}/transfer/`,
          {
            amount: amount.toString(),
            currency: 'XAF',
            to: toPhoneNumber,
            description,
            external_reference: externalReference,
          },
          {
            headers: {
              Authorization: `Token ${this.permanentToken}`,
              'Content-Type': 'application/json',
            },
          },
        ),
      );

      this.logger.log('📥 Réponse reçue de Campay (transfer).');
      this.logger.debug(`📊 Contenu brut réponse : ${JSON.stringify(response.data)}`);

      if (!response?.data) {
        this.logger.error('❌ Réponse vide pour transfer.');
        throw new Error('Pas de données dans la réponse de Campay.');
      }

      this.logger.log('✅ Transfert déclenché avec succès.');
      return { campayResponse: response.data, externalReference };
    } catch (error) {
      this.logger.error(`💥 Erreur Campay transfer : ${error.response?.data?.message || error.message}`);
      this.logger.debug(`Stack trace: ${error.stack}`);
      throw error;
    } finally {
      this.logger.log('🔚 Fin de transferFunds.');
    }
  }


  /**
   * @desc Récupère le statut d'une transaction Campay.
   * @param campayReference La référence Campay de la transaction.
   * @returns Le statut de la transaction.
   */
  async getTransactionStatus(campayReference: string): Promise<any> {
    this.logger.log('🔔 Méthode getTransactionStatus appelée...');
    this.logger.log(`➡️ Référence Campay reçue : ${campayReference}`);

    try {
      this.logger.log('📡 Envoi de la requête HTTP pour récupérer le statut...');
      const response = await lastValueFrom(
        this.httpService.get(
          `${this.baseUrl}/transaction/${campayReference}/`, {
            headers: {
              Authorization: `Token ${this.permanentToken}`,
              'Content-Type': 'application/json',
            },
          },
        ),
      );

      this.logger.log('📥 Réponse reçue de l’API Campay.');
      if (!response || !response.data) {
        this.logger.error('❌ Aucune donnée reçue pour le statut de la transaction.');
        throw new Error('Pas de données dans la réponse de Campay.');
      }
      this.logger.log('✅ Statut de transaction récupéré avec succès.');
      this.logger.log(`📊 Données du statut de Campay : ${JSON.stringify(response.data)}`);

      return response.data;
    } catch (error) {
      this.logger.error(
        `💥 Erreur lors de la récupération du statut de transaction pour ${campayReference} : ${error.response?.data?.message || error.message}`,
        error.stack,
      );
      throw new Error('Échec de la récupération du statut de transaction Campay.');
    } finally {
      this.logger.log('🔚 Fin de la méthode getTransactionStatus.');
    }
  }

  /**
   * @desc Valide la signature HMAC-SHA256 d'un webhook Campay.
   * @param signature L'en-tête X-Signature-Hash de la requête.
   * @param payload Le corps de la requête brute.
   * @returns True si la signature est valide, sinon false.
   */
  validateWebhookSignature(signature: string, payload: Buffer): boolean {
    this.logger.log('🔔 Méthode validateWebhookSignature appelée...');
    if (!this.webhookKey) {
      this.logger.warn('⚠️ CAMPAY_WEBHOOK_KEY manquant. La validation de signature est désactivée.');
      return false;
    }

    try {
      this.logger.log('🔐 Validation de la signature du webhook avec HMAC-SHA256...');
      const hmac = crypto.createHmac('sha256', this.webhookKey);
      hmac.update(payload);
      const computedSignature = hmac.digest('hex');

      const isValid = crypto.timingSafeEqual(Buffer.from(signature, 'utf8'), Buffer.from(computedSignature, 'utf8'));

      if (isValid) {
        this.logger.log('✅ Signature du webhook valide.');
      } else {
        this.logger.error('❌ Signature du webhook invalide.');
      }
      return isValid;
    } catch (error) {
      this.logger.error('💥 Erreur lors de la validation du webhook signature.', error.stack);
      return false;
    } finally {
      this.logger.log('🔚 Fin de la méthode validateWebhookSignature.');
    }
  }
}
