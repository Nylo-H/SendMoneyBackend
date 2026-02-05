import {
  IsOptional,
  IsString,
  IsInt,
  Min,
  IsBoolean,
  IsNumber,
  IsNotEmpty,
} from 'class-validator';

export class UpdateSubscriptionPlanDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsNumber()
  price?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  durationMonths?: number;

  @IsString()
  @IsNotEmpty()
  dailyCeiling: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
