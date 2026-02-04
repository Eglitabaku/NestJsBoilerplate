import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from "@nestjs/common";
import { UsersService } from "./users.service";
import { CreateUserDto } from "./dto";
import { UpdateUserDto } from "./dto";
import { UserListQueryDto } from "./dto";
import { UserResponse } from "./dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from "@nestjs/swagger";
import { ApiPaginatedQuery } from "../../common/decorators";
import { User, Attachment, Blob } from "@prisma/client";

type UserWithAvatar = User & {
  attachments?: (Attachment & {
    blob?: Blob | null;
  })[];
};

@ApiTags("users")
@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @ApiOperation({ summary: "Create a new user" })
  @ApiResponse({ status: 201, description: "User created successfully" })
  async create(@Body() createUserDto: CreateUserDto) {
    const user = await this.usersService.create(createUserDto);
    return this.serializeUser(user);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get()
  @ApiOperation({ summary: "List all users with optional filters" })
  @ApiPaginatedQuery([
    { name: "email", description: "Filter by email (partial match)" },
    {
      name: "fullName",
      description: "Filter by first or last name (partial match)",
    },
  ])
  @ApiResponse({ status: 200, description: "Users retrieved successfully" })
  async findAll(@Query() query: UserListQueryDto) {
    const result = await this.usersService.findAll(query);
    return {
      records: result.records.map((user) =>
        this.serializeUser(user as UserWithAvatar),
      ),
      meta: result.meta,
    };
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get(":id")
  @ApiOperation({ summary: "Get a user by ID" })
  @ApiResponse({ status: 200, description: "User retrieved successfully" })
  async findOne(@Param("id") id: string) {
    const user = await this.usersService.findOne(BigInt(id));
    return this.serializeUser(user as UserWithAvatar);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Patch(":id")
  @ApiOperation({ summary: "Update a user" })
  @ApiResponse({ status: 200, description: "User updated successfully" })
  async update(@Param("id") id: string, @Body() updateUserDto: UpdateUserDto) {
    const user = await this.usersService.update(BigInt(id), updateUserDto);
    return this.serializeUser(user as UserWithAvatar);
  }

  private serializeUser(user: UserWithAvatar | null): UserResponse | null {
    if (!user) return null;

    const avatarUrl = user.attachments?.[0]?.blob?.key
      ? `/uploads/${user.attachments[0].blob.key}`
      : null;

    return {
      id: user.id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      address: user.address,
      phone: user.phone,
      confirmedAt: user.confirmedAt,
      createdAt: user.createdAt,
      avatarUrl,
    };
  }
}
