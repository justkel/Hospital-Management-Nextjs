import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  GraphQLErrorShape,
  handleGraphQLError,
} from '@/lib/handle-graphql-error';

const GATEWAY_URL = process.env.NEXT_PUBLIC_GATEWAY_URL!;

interface BillingReviewFinding {
  id: string;
  code: string;
  severity: 'INFO' | 'REVIEW';
  title: string;
  description: string;
  chargeIds: string[];
  difference: number | null;
  currency: string | null;
}

interface VisitBillingReview {
  generatedAt: string;
  reviewedChargeCount: number;
  unverifiedCatalogPriceCount: number;
  findings: BillingReviewFinding[];
}

interface BillingReviewResponse {
  data?: { visitBillingReview?: VisitBillingReview };
  errors?: GraphQLErrorShape[];
}

const REVIEW_QUERY = `
  query VisitBillingReview($visitId: ID!) {
    visitBillingReview(visitId: $visitId) {
      generatedAt
      reviewedChargeCount
      unverifiedCatalogPriceCount
      findings {
        id
        code
        severity
        title
        description
        chargeIds
        difference
        currency
      }
    }
  }
`;

export async function GET(req: Request) {
  const accessToken = (await cookies()).get('access_token')?.value;

  if (!accessToken) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const visitId = new URL(req.url).searchParams.get('visitId');
  if (!visitId) {
    return NextResponse.json({ error: 'Missing visitId' }, { status: 400 });
  }

  try {
    const res = await fetch(GATEWAY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        query: REVIEW_QUERY,
        variables: { visitId },
      }),
      cache: 'no-store',
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: 'Billing review service is unavailable' },
        { status: 502 },
      );
    }

    const json: BillingReviewResponse = await res.json();
    const errorResponse = handleGraphQLError(json.errors);
    if (errorResponse) return errorResponse;

    if (!json.data?.visitBillingReview) {
      return NextResponse.json(
        { error: 'Failed to run billing review' },
        { status: 500 },
      );
    }

    return NextResponse.json({ review: json.data.visitBillingReview });
  } catch (error) {
    console.error('Billing review request failed:', error);
    return NextResponse.json(
      { error: 'Unable to run billing review' },
      { status: 500 },
    );
  }
}
