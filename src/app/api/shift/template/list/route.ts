import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { print } from "graphql";
import { handleGraphQLError, type GraphQLErrorShape } from "@/lib/handle-graphql-error";
import {
  ShiftManagementLookupsDocument,
  type ShiftManagementLookupsQuery,
  type ShiftManagementLookupsQueryVariables,
} from "@/shared/graphql/generated/graphql";

const GATEWAY_URL = process.env.NEXT_PUBLIC_GATEWAY_URL!;

export async function GET(req: Request) {
  const accessToken = (await cookies()).get("access_token")?.value;
  if (!accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const page = Number(searchParams.get("page") ?? 1);
  const limit = Number(searchParams.get("limit") ?? 100);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1) {
    return NextResponse.json({ error: "Invalid pagination" }, { status: 400 });
  }

  try {
    const variables: ShiftManagementLookupsQueryVariables = {
      templatePagination: { page, limit },
    };
    const response = await fetch(GATEWAY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        query: print(ShiftManagementLookupsDocument),
        variables,
      }),
    });
    const json = (await response.json()) as {
      data?: ShiftManagementLookupsQuery;
      errors?: GraphQLErrorShape[];
    };
    const errorResponse = handleGraphQLError(json.errors);
    if (errorResponse) return errorResponse;
    if (!json.data?.shiftTemplates) {
      return NextResponse.json(
        { error: "Failed to fetch shift templates" },
        { status: 500 },
      );
    }

    return NextResponse.json({ shiftTemplates: json.data.shiftTemplates });
  } catch (error) {
    console.error("List shift templates API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
