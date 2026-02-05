// dto/create-saving.dto.ts
import {
  IsString,
  IsUUID,
  IsDateString,
  IsNumberString,
} from 'class-validator';
import { IsFutureDate } from 'src/utils/validator/is-future-date.validator';

export class CreateSavingDto {
  @IsString()
  goalName: string;

  @IsNumberString()
  targetAmount: string;

  @IsDateString(
    {},
    { message: 'endDate doit être une date valide (YYYY-MM-DD)' },
  )
  @IsFutureDate({
    message: 'La date de fin doit être postérieure à aujourd’hui',
  })
  endDate: string;
}
