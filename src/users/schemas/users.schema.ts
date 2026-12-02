import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema()
export class User {
  @Prop({ required: true })
    name: string;

  @Prop({ required: true, unique: true })
    email: string;

  @Prop({ required: true, select: false })
    password: string;

  @Prop({ select: false })
    accessToken:string;

  @Prop({ select: false })
    refreshToken:string;

  @Prop({ default: false })
    isEnabled: boolean;
}

export type UserDocument = User & Document;

export const UserSchema = SchemaFactory.createForClass(User);
