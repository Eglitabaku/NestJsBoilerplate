import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from "@nestjs/common";
import { Observable } from "rxjs";
import { map } from "rxjs/operators";

export interface DataResponse<T> {
  data: T;
  meta?: Record<string, unknown>;
}

@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, DataResponse<T> | T>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<DataResponse<T> | T> {
    return next.handle().pipe(
      map((data: unknown) => {
        // If it's already wrapped or is a paginated response, return as is
        if (
          data &&
          typeof data === "object" &&
          ("data" in data || "records" in data)
        ) {
          return data as T;
        }
        return { data: data as T };
      }),
    );
  }
}
