import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateDepartmentDto {
  @ApiProperty({ description: 'Name of the department' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Description of the department' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ description: 'Is the department active?', required: false })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
