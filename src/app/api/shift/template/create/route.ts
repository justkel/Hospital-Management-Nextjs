import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { print } from "graphql";
import { idempotencyHeaders } from "@/lib/idempotency";
import { handleGraphQLError, type GraphQLErrorShape } from "@/lib/handle-graphql-error";
import {
  CreateShiftTemplateDocument,
  type CreateShiftTemplateMutation,
  type CreateShiftTemplateMutationVariables,
} from "@/shared/graphql/generated/graphql";

const GATEWAY_URL = process.env.NEXT_PUBLIC_GATEWAY_URL!;

export async function POST(req: Request) {
  const accessToken = (await cookies()).get("access_token")?.value;
  if (!accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const variables: CreateShiftTemplateMutationVariables = {
      data: await req.json(),
    };
    const response = await fetch(GATEWAY_URL, {
      method: "POST",
      headers: {
        ...idempotencyHeaders(req),
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        query: print(CreateShiftTemplateDocument),
        variables,
      }),
    });
    const json = (await response.json()) as {
      data?: CreateShiftTemplateMutation;
      errors?: GraphQLErrorShape[];
    };
    const errorResponse = handleGraphQLError(json.errors);
    if (errorResponse) return errorResponse;
    if (!json.data?.createShiftTemplate) {
      return NextResponse.json(
        { error: "Failed to create shift template" },
        { status: 500 },
      );
    }

    return NextResponse.json(json.data.createShiftTemplate);
  } catch (error) {
    console.error("Create shift template API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
