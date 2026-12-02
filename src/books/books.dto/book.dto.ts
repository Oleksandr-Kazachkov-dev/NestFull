import { ApiProperty } from '@nestjs/swagger';
import { CreateBookDto } from './create-books.dto';

export class BookDto extends CreateBookDto {
  @ApiProperty()
  _id: string;
}
