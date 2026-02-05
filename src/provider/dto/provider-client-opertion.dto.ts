import {
  IsUUID,
  IsInt,
  Min,
  IsString,
  IsOptional,
  Matches,
  IsEnum,
} from 'class-validator';

export enum OperationType {
  DEPOSIT = 'DEPOSIT',
  WITHDRAWAL = 'WITHDRAWAL',
}
export class ProviderClientOperationDto {
  @IsUUID()
  providerId: string;

  @IsUUID()
  clientUserId: string;

  @IsInt()
  @Min(1)
  amount: number;

  @IsString()
  @Matches(/^\d{4}$/, { message: 'Le PIN doit contenir exactement 4 chiffres' })
  pin: string;

  @IsOptional()
  @IsString()
  reference?: string;

  @IsEnum(OperationType, {
    message: 'operationType doit être DEPOSIT ou WITHDRAWAL',
  })
  operationType: OperationType;
}
