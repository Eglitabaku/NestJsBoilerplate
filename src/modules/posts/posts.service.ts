import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreatePostDto } from "./dto/create-post.dto";
import { AttachmentsService } from "../attachments/attachments.service";
import { RecordType } from "../attachments/enums/record-type.enum";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { createPaginatedResponse } from "../../common/utils/pagination.util";

@Injectable()
export class PostsService {
  constructor(
    private prisma: PrismaService,
    private attachmentsService: AttachmentsService,
  ) {}

  async create(createPostDto: CreatePostDto, userId: bigint) {
    const { attachments, ...postData } = createPostDto;

    const post = await this.prisma.post.create({
      data: {
        ...postData,
        authorId: userId,
      },
    });

    if (attachments && attachments.length > 0) {
      for (const blobId of attachments) {
        await this.attachmentsService.attach(
          RecordType.Post,
          post.id,
          "attachments",
          BigInt(blobId),
        );
      }
    }

    return post;
  }

  async findAll(paginationQuery: PaginationQueryDto) {
    const { page, perPage } = paginationQuery;
    const skip = (page - 1) * perPage;

    const [records, total] = await Promise.all([
      this.prisma.post.findMany({
        skip,
        take: perPage,
        include: {
          author: true,
          attachments: { include: { blob: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.post.count(),
    ]);

    return createPaginatedResponse(records, total, page, perPage);
  }

  async findOne(id: bigint) {
    const post = await this.prisma.post.findUnique({
      where: { id },
      include: {
        author: true,
        attachments: { include: { blob: true } },
      },
    });

    if (!post) {
      throw new NotFoundException("Post not found");
    }

    return post;
  }

  async update(
    id: bigint,
    updatePostDto: { title?: string; content?: string; attachments?: string[] },
    userId: bigint,
  ) {
    const post = await this.findOne(id);
    if (post.authorId !== userId) {
      throw new UnauthorizedException();
    }

    const { attachments, ...postData } = updatePostDto;

    const updatedPost = await this.prisma.post.update({
      where: { id },
      data: postData,
    });

    if (attachments && attachments.length > 0) {
      for (const blobId of attachments) {
        await this.attachmentsService.attach(
          RecordType.Post,
          updatedPost.id,
          "attachments",
          BigInt(blobId),
        );
      }
    }

    return updatedPost;
  }

  async remove(id: bigint, userId: bigint) {
    const post = await this.findOne(id);
    if (post.authorId !== userId) {
      throw new UnauthorizedException();
    }

    await this.prisma.post.delete({ where: { id } });
    return post;
  }
}
