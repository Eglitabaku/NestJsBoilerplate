import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from "@nestjs/common";
import { PostsService } from "./posts.service";
import { CreatePostDto, UpdatePostDto } from "./dto/create-post.dto";
import { PostResponse } from "./dto/post-response.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from "@nestjs/swagger";
import { ApiPaginatedQuery } from "../../common/decorators";
import { User, Post as PostModel, Attachment, Blob } from "@prisma/client";

type PostWithRelations = PostModel & {
  author?: User | null;
  attachments?: (Attachment & { blob?: Blob | null })[];
};

@ApiTags("posts")
@Controller("posts")
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post()
  @ApiOperation({ summary: "Create a new post" })
  @ApiResponse({ status: 201, description: "Post created successfully" })
  async create(
    @Body() createPostDto: CreatePostDto,
    @Req() req: { user: User },
  ) {
    const post = await this.postsService.create(
      createPostDto,
      BigInt(req.user.id),
    );
    return this.serializePost(post);
  }

  @Get()
  @ApiOperation({ summary: "List all posts" })
  @ApiPaginatedQuery()
  @ApiResponse({ status: 200, description: "Posts retrieved successfully" })
  async findAll(@Query() paginationQuery: PaginationQueryDto) {
    const result = await this.postsService.findAll(paginationQuery);
    return {
      records: result.records.map((post) => this.serializePost(post)),
      meta: result.meta,
    };
  }

  @Get(":id")
  @ApiOperation({ summary: "Get a post by ID" })
  @ApiResponse({ status: 200, description: "Post retrieved successfully" })
  async findOne(@Param("id") id: string) {
    const post = await this.postsService.findOne(BigInt(id));
    return this.serializePost(post);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Put(":id")
  @ApiOperation({ summary: "Update a post" })
  @ApiResponse({ status: 200, description: "Post updated successfully" })
  async update(
    @Param("id") id: string,
    @Body() updatePostDto: UpdatePostDto,
    @Req() req: { user: User },
  ) {
    const post = await this.postsService.update(
      BigInt(id),
      updatePostDto,
      BigInt(req.user.id),
    );
    return this.serializePost(post);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Delete(":id")
  @ApiOperation({ summary: "Delete a post" })
  @ApiResponse({ status: 200, description: "Post deleted successfully" })
  async remove(@Param("id") id: string, @Req() req: { user: User }) {
    await this.postsService.remove(BigInt(id), BigInt(req.user.id));
    return { success: true };
  }

  private serializePost(post: PostWithRelations | null): PostResponse | null {
    if (!post) return null;
    return {
      id: post.id.toString(),
      title: post.title,
      content: post.content,
      createdAt: post.createdAt,
      author: post.author
        ? {
            id: post.author.id.toString(),
            firstName: post.author.firstName,
            lastName: post.author.lastName,
          }
        : null,
      attachments:
        post.attachments?.map((a) => ({
          id: a.id.toString(),
          name: a.name,
          url: a.blob ? `/uploads/${a.blob.key}` : null,
        })) || [],
    };
  }
}
