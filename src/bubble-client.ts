export interface BubbleConfig {
  appName: string;
  apiToken: string;
  baseUrl?: string;
  environment?: "live" | "test";
}

export interface BubbleListResponse<T = Record<string, unknown>> {
  response: {
    results: T[];
    count: number;
    remaining: number;
    cursor: number;
  };
}

export interface BubbleObjectResponse<T = Record<string, unknown>> {
  response: T;
}

export interface BubbleCreateResponse {
  id: string;
  status: number;
}

export interface ListObjectsParams {
  type: string;
  cursor?: number;
  limit?: number;
  sort_field?: string;
  descending?: boolean;
  constraints?: Array<{
    key: string;
    constraint_type: string;
    value?: unknown;
  }>;
}

export class BubbleClient {
  private baseUrl: string;
  private headers: Record<string, string>;

  constructor(config: BubbleConfig) {
    const env = config.environment ?? "live";
    const apiVersion = "api/1.1";
    this.baseUrl = config.baseUrl
      ? `${config.baseUrl}/${apiVersion}`
      : `https://${config.appName}.bubbleapps.io/${apiVersion}`;
    if (env === "test") {
      this.baseUrl = this.baseUrl.replace("bubbleapps.io/", "bubbleapps.io/version-test/");
    }
    this.headers = {
      "Authorization": `Bearer ${config.apiToken}`,
      "Content-Type": "application/json",
    };
  }

  async listObjects<T = Record<string, unknown>>(
    params: ListObjectsParams
  ): Promise<BubbleListResponse<T>> {
    const url = new URL(`${this.baseUrl}/obj/${encodeURIComponent(params.type)}`);
    if (params.cursor !== undefined) url.searchParams.set("cursor", String(params.cursor));
    if (params.limit !== undefined) url.searchParams.set("limit", String(params.limit));
    if (params.sort_field) url.searchParams.set("sort_field", params.sort_field);
    if (params.descending !== undefined) url.searchParams.set("descending", String(params.descending));
    if (params.constraints?.length) {
      url.searchParams.set("constraints", JSON.stringify(params.constraints));
    }

    const res = await fetch(url.toString(), { headers: this.headers });
    if (!res.ok) throw new Error(`Bubble API error ${res.status}: ${await res.text()}`);
    return res.json() as Promise<BubbleListResponse<T>>;
  }

  async getObject<T = Record<string, unknown>>(
    type: string,
    id: string
  ): Promise<BubbleObjectResponse<T>> {
    const res = await fetch(
      `${this.baseUrl}/obj/${encodeURIComponent(type)}/${encodeURIComponent(id)}`,
      { headers: this.headers }
    );
    if (!res.ok) throw new Error(`Bubble API error ${res.status}: ${await res.text()}`);
    return res.json() as Promise<BubbleObjectResponse<T>>;
  }

  async createObject(
    type: string,
    fields: Record<string, unknown>
  ): Promise<BubbleCreateResponse> {
    const res = await fetch(`${this.baseUrl}/obj/${encodeURIComponent(type)}`, {
      method: "POST",
      headers: this.headers,
      body: JSON.stringify(fields),
    });
    if (!res.ok) throw new Error(`Bubble API error ${res.status}: ${await res.text()}`);
    return res.json() as Promise<BubbleCreateResponse>;
  }

  async updateObject(
    type: string,
    id: string,
    fields: Record<string, unknown>
  ): Promise<void> {
    const res = await fetch(
      `${this.baseUrl}/obj/${encodeURIComponent(type)}/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: this.headers,
        body: JSON.stringify(fields),
      }
    );
    if (!res.ok) throw new Error(`Bubble API error ${res.status}: ${await res.text()}`);
  }

  async deleteObject(type: string, id: string): Promise<void> {
    const res = await fetch(
      `${this.baseUrl}/obj/${encodeURIComponent(type)}/${encodeURIComponent(id)}`,
      { method: "DELETE", headers: this.headers }
    );
    if (!res.ok) throw new Error(`Bubble API error ${res.status}: ${await res.text()}`);
  }

  async triggerWorkflow(
    workflowName: string,
    body: Record<string, unknown>
  ): Promise<unknown> {
    const res = await fetch(`${this.baseUrl}/wf/${encodeURIComponent(workflowName)}`, {
      method: "POST",
      headers: this.headers,
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Bubble API error ${res.status}: ${await res.text()}`);
    return res.json();
  }
}
