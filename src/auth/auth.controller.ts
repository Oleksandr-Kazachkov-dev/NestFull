import { Body, Controller, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CreateUserDto } from '../users/dto/create-user.dto';
import JwtAuthGuard from '../guards/local.auth.guards';
import AuthService from './auth.service';
import { AuthDto, RefreshTokenDto } from './dto/auth.log.dto';
import JwtTokensDto from './dto/tokens.dto/tokens.dto';

@ApiTags('Auth')
@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('sign-up')
  @ApiCreatedResponse({ description: 'Returns the new user ID, name, and email.' })
  signUp(@Body() dto: CreateUserDto) {
    return this.authService.create(dto);
  }

  @Post('sign-in')
  @HttpCode(200)
  @ApiOkResponse({ type: JwtTokensDto })
  signIn(@Body() dto: AuthDto) {
    return this.authService.signIn(dto);
  }

  @Post('refreshTokens')
  @HttpCode(200)
  @ApiOkResponse({ type: JwtTokensDto })
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(204)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async logout(@Req() request: { user: { id: string; accessToken: string } }) {
    await this.authService.signOut(request.user.id, request.user.accessToken);
  }
}
