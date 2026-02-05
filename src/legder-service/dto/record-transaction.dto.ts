// src/ledger/dto/record-transaction.dto.ts
import {
  IsUUID,
  IsString,
  IsNotEmpty,
  IsNumberString,
  IsEnum,
  IsOptional,
  IsBoolean,
  ValidateIf,
} from 'class-validator';
import * as accountConstants from '../constants/account.constants';

export class RecordTransactionDto {
  @IsUUID('4', { message: 'transactionId doit être un UUID valide' })
  transactionId: string;

  /**
   * ✅ walletId peut être null pour les transactions internes
   * mais requis pour les transactions utilisateurs
   */
  @ValidateIf((o) => !o.internalTransaction) // seulement validé si pas interne
  @IsUUID('4', { message: 'walletId doit être un UUID valide' })
  @IsOptional()
  walletId?: string | null; // <-- ✅ autorise null explicitement

  @IsEnum(accountConstants.ACCOUNT_CODES, {
    message: `debitAccountId doit être un code valide du plan comptable (${Object.values(
      accountConstants.ACCOUNT_CODES,
    ).join(', ')})`,
  })
  debitAccountId: accountConstants.AccountCode;

  @IsEnum(accountConstants.ACCOUNT_CODES, {
    message: `creditAccountId doit être un code valide du plan comptable (${Object.values(
      accountConstants.ACCOUNT_CODES,
    ).join(', ')})`,
  })
  creditAccountId: accountConstants.AccountCode;

  @IsNumberString({}, { message: 'amountMinor doit être un nombre valide' })
  @IsNotEmpty()
  amountMinor: string;

  @IsString()
  @IsNotEmpty({ message: 'description ne peut pas être vide' })
  description: string;

  @IsBoolean()
  @IsOptional()
  internalTransaction?: boolean = false; // ✅ flag clair pour les opérations internes
}
