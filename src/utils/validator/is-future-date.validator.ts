// validators/is-future-date.validator.ts
import {
  registerDecorator,
  ValidationOptions,
  ValidationArguments,
} from 'class-validator';

export function IsFutureDate(validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: 'isFutureDate',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: any) {
          if (!value) return false;
          const inputDate = new Date(value);
          const now = new Date();

          // Comparer uniquement les dates (pas les heures)
          inputDate.setHours(0, 0, 0, 0);
          now.setHours(0, 0, 0, 0);

          return inputDate > now;
        },
        defaultMessage(args: ValidationArguments) {
          return `${args.property} doit être une date future (strictement postérieure à aujourd'hui)`;
        },
      },
    });
  };
}
