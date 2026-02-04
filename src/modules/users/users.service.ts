import { Injectable, ConflictException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { Prisma } from "@prisma/client";
import * as bcrypt from "bcrypt";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { UserListQueryDto } from "./dto/user-list-query.dto";
import { AttachmentsService } from "../attachments/attachments.service";
import { RecordType } from "../attachments/enums/record-type.enum";
import { PhoneHelper } from "../../common/utils/phone.helper";

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private attachmentsService: AttachmentsService,
  ) {}

  async create(createUserDto: CreateUserDto) {
    const { password, avatar, ...userData } = createUserDto;

    if (userData.phone) {
      const internationalized = PhoneHelper.internationalize(userData.phone);
      if (internationalized) {
        userData.phone = internationalized;
      }
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { email: userData.email },
    });

    if (existingUser) {
      throw new ConflictException("An account with this email already exists.");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await this.prisma.user.create({
      data: {
        ...userData,
        passwordDigest: hashedPassword,
        confirmationToken: Math.random().toString(36).substring(2, 15),
        confirmationSentAt: new Date(),
      },
    });

    if (avatar && /^\d+$/.test(avatar)) {
      await this.attachmentsService.attach(
        RecordType.User,
        user.id,
        "avatar",
        BigInt(avatar),
      );
    }

    return user;
  }

  async findOne(id: bigint) {
    return this.prisma.user.findUnique({
      where: { id },
      include: {
        attachments: {
          where: { name: "avatar" },
          include: { blob: true },
        },
      },
    });
  }

  async findAll(query: UserListQueryDto) {
    const page = query.page ?? 1;
    const perPage = query.perPage ?? 20;
    const skip = (page - 1) * perPage;

    const where = this.buildWhereClause(query);

    const [records, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: perPage,
        orderBy: { createdAt: "desc" },
        include: {
          attachments: {
            where: { name: "avatar" },
            include: { blob: true },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      records,
      meta: {
        total_count: total,
        current_page: page,
        per_page: perPage,
      },
    };
  }

  private buildWhereClause(query: UserListQueryDto): Prisma.UserWhereInput {
    const conditions: Prisma.UserWhereInput[] = [];

    if (query.email) {
      conditions.push({
        email: {
          contains: query.email,
          mode: "insensitive",
        },
      });
    }

    if (query.fullName) {
      conditions.push({
        OR: [
          {
            firstName: {
              contains: query.fullName,
              mode: "insensitive",
            },
          },
          {
            lastName: {
              contains: query.fullName,
              mode: "insensitive",
            },
          },
        ],
      });
    }

    if (conditions.length === 0) {
      return {};
    }

    return { AND: conditions };
  }

  async update(id: bigint, updateUserDto: UpdateUserDto) {
    const { password, avatar, ...userData } = updateUserDto;
    const data: Prisma.UserUpdateInput = { ...userData };

    if (data.phone && typeof data.phone === "string") {
      const internationalized = PhoneHelper.internationalize(data.phone);
      if (internationalized) {
        data.phone = internationalized;
      }
    }

    if (password) {
      data.passwordDigest = await bcrypt.hash(password, 10);
    }

    const user = await this.prisma.user.update({
      where: { id },
      data,
    });

    if (avatar && /^\d+$/.test(avatar)) {
      await this.attachmentsService.attach(
        RecordType.User,
        user.id,
        "avatar",
        BigInt(avatar),
      );
    }

    return this.findOne(id);
  }
}
