import { Controller, Post, Body, Get, UseGuards, Req } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { JwtAuthGuard } from "./guards/jwt-auth.guard";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { User } from "@prisma/client";

@ApiTags("sessions")
@Controller("sessions")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post()
  @ApiOperation({ summary: "Login" })
  async login(@Body() loginDto: LoginDto) {
    const result = await this.authService.login(loginDto);
    // Explicitly shape response to match SessionsController#serialize_user
    return {
      id: result.user.id.toString(),
      email: result.user.email,
      firstName: result.user.firstName,
      lastName: result.user.lastName,
      authenticationToken: result.access_token,
    };
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get("show")
  @ApiOperation({ summary: "Get current user profile" })
  show(@Req() req: { user: User }) {
    const user = req.user;
    return {
      id: user.id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
    };
  }
}
