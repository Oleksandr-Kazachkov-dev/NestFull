import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength, MinLength,
} from 'class-validator';

export class CreateBookDto {
  @IsNotEmpty()
  @MaxLength(128)
  @IsString()
  @ApiProperty({ type: String, description: 'Name of the Book' })
    name: string;

  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(128)
  @IsString()
  @ApiProperty({ type: String, description: 'Style of the book' })
    style: string;

  @IsNumber()
  @ApiProperty({ type: Number, description: 'Rate of the book' })
    rate: number;

  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(128)
  @IsString()
  @ApiProperty({ type: String, description: 'Name of the author' })
    author: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ApiProperty({ type: [String], required: false })
    comments?: string[];
}
