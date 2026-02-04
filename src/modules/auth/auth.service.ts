import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "../../prisma/prisma.service";
import * as bcrypt from "bcrypt";
import { LoginDto } from "./dto/login.dto";
import { User } from "@prisma/client";

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async validateUser(email: string, pass: string): Promise<User | null> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (
      user &&
      user.passwordDigest &&
      (await bcrypt.compare(pass, user.passwordDigest))
    ) {
      if (!user.confirmedAt) {
        throw new UnauthorizedException("Please confirm your email first");
      }
      return user;
    }
    return null;
  }

  async login(loginDto: LoginDto) {
    const user = await this.validateUser(loginDto.email, loginDto.password);
    if (!user) {
      throw new UnauthorizedException(
        "Email does not exist or password is incorrect",
      );
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        signInCount: user.signInCount + 1,
        lastSignInAt: user.currentSignInAt,
        currentSignInAt: new Date(),
      },
    });

    const payload = { email: user.email, sub: user.id.toString() };
    return {
      user,
      access_token: this.jwtService.sign(payload),
    };
  }
}
