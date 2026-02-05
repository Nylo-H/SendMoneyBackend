// dto/contribute-saving.dto.ts
import { IsNotEmpty, IsNumberString } from 'class-validator';

export class ContributeSavingDto {
  @IsNotEmpty({ message: 'Le montant de contribution est requis' })
  @IsNumberString({}, { message: 'amountMinor doit être une valeur numérique' })
  amountMinor: string;
}
