import { useMemo, useState } from "react";
import { Action, ActionPanel, Color, Icon, List } from "@hocus/api";

type Category = "1xx" | "2xx" | "3xx" | "4xx" | "5xx";

interface StatusCode {
  code: number;
  phrase: string;
  category: Category;
  rfc: string;
  summary: string;
  causes: string;
}

const STATUS_CODES: StatusCode[] = [
  // 1xx Informational
  { code: 100, phrase: "Continue", category: "1xx", rfc: "RFC 9110", summary: "The initial part of a request has been received and the client should continue sending the request body.", causes: "Sent in response to an `Expect: 100-continue` header before uploading large payloads." },
  { code: 101, phrase: "Switching Protocols", category: "1xx", rfc: "RFC 9110", summary: "The server agrees to switch protocols as requested via the `Upgrade` header.", causes: "WebSocket handshakes (`Upgrade: websocket`) or HTTP/2 cleartext upgrades." },
  { code: 102, phrase: "Processing", category: "1xx", rfc: "RFC 2518", summary: "The server has accepted the WebDAV request and is still processing it to prevent client timeout.", causes: "Long-running WebDAV operations." },
  { code: 103, phrase: "Early Hints", category: "1xx", rfc: "RFC 8297", summary: "Returns preliminary `Link` headers so the user agent can start preloading resources before the final response.", causes: "CDN or server-side preloading of critical CSS, fonts, or scripts." },

  // 2xx Success
  { code: 200, phrase: "OK", category: "2xx", rfc: "RFC 9110", summary: "The request succeeded and the response contains the requested representation or action result.", causes: "Standard successful `GET`, `POST`, `PUT`, or `PATCH` requests." },
  { code: 201, phrase: "Created", category: "2xx", rfc: "RFC 9110", summary: "The request succeeded and resulted in one or more new resources being created.", causes: "REST `POST` endpoints creating a database record, typically returning a `Location` header." },
  { code: 202, phrase: "Accepted", category: "2xx", rfc: "RFC 9110", summary: "The request has been accepted for asynchronous processing, but execution has not yet completed.", causes: "Background jobs, message queues, batch imports, or webhooks." },
  { code: 203, phrase: "Non-Authoritative Information", category: "2xx", rfc: "RFC 9110", summary: "The request succeeded, but the payload was modified by a transforming proxy.", causes: "Intermediary proxies modifying response headers or content." },
  { code: 204, phrase: "No Content", category: "2xx", rfc: "RFC 9110", summary: "The request succeeded and there is no response body to return.", causes: "Successful `DELETE` requests, `PUT` updates, or CORS preflight `OPTIONS` responses." },
  { code: 205, phrase: "Reset Content", category: "2xx", rfc: "RFC 9110", summary: "Tells the user agent to reset the document view that sent the request.", causes: "Form submissions instructing the client to clear input fields." },
  { code: 206, phrase: "Partial Content", category: "2xx", rfc: "RFC 9110", summary: "The server is delivering only part of the resource due to a `Range` header.", causes: "Video/audio streaming, resumable downloads, and byte-range requests." },
  { code: 207, phrase: "Multi-Status", category: "2xx", rfc: "RFC 4918", summary: "Conveys status codes for multiple independent operations in a single XML/WebDAV response.", causes: "WebDAV batch operations." },
  { code: 208, phrase: "Already Reported", category: "2xx", rfc: "RFC 5842", summary: "Avoids repeatedly enumerating members of WebDAV bindings already listed earlier.", causes: "WebDAV `DAV:propstat` responses." },
  { code: 226, phrase: "IM Used", category: "2xx", rfc: "RFC 3229", summary: "The server fulfilled a `GET` request using delta encoding / instance manipulations.", causes: "HTTP delta-encoding caches." },

  // 3xx Redirection
  { code: 300, phrase: "Multiple Choices", category: "3xx", rfc: "RFC 9110", summary: "The request has more than one possible representation and the client should choose one.", causes: "Content negotiation with multiple formats or languages." },
  { code: 301, phrase: "Moved Permanently", category: "3xx", rfc: "RFC 9110", summary: "The requested resource has been permanently assigned a new URI in the `Location` header.", causes: "Domain migrations, HTTP-to-HTTPS upgrades, or permanent URL restructures." },
  { code: 302, phrase: "Found", category: "3xx", rfc: "RFC 9110", summary: "The resource temporarily resides at a different URI; clients typically change `POST` to `GET`.", causes: "OAuth login flows, temporary redirects, and post-login redirects." },
  { code: 303, phrase: "See Other", category: "3xx", rfc: "RFC 9110", summary: "Directs the client to retrieve the result at another URI using `GET`.", causes: "Post/Redirect/Get (PRG) pattern after form submissions." },
  { code: 304, phrase: "Not Modified", category: "3xx", rfc: "RFC 9110", summary: "The cached representation is still fresh; no response body is sent.", causes: "Conditional requests using `If-None-Match` (ETag) or `If-Modified-Since`." },
  { code: 307, phrase: "Temporary Redirect", category: "3xx", rfc: "RFC 9110", summary: "Temporary redirect that strictly preserves the original HTTP method and body.", causes: "API endpoint redirects where `POST`/`PUT` must not be downgraded to `GET`." },
  { code: 308, phrase: "Permanent Redirect", category: "3xx", rfc: "RFC 9110", summary: "Permanent redirect that strictly preserves the original HTTP method and body.", causes: "Permanent API route moves requiring `POST` preservation." },

  // 4xx Client Error
  { code: 400, phrase: "Bad Request", category: "4xx", rfc: "RFC 9110", summary: "The server cannot process the request due to malformed syntax or invalid parameters.", causes: "Invalid JSON payload, missing required fields, or schema validation failure." },
  { code: 401, phrase: "Unauthorized", category: "4xx", rfc: "RFC 9110", summary: "Authentication is required and has failed or has not yet been provided.", causes: "Missing, expired, or invalid `Authorization` Bearer token or API key." },
  { code: 402, phrase: "Payment Required", category: "4xx", rfc: "RFC 9110", summary: "Reserved for future use; commonly used by APIs for billing or quota exhaustion.", causes: "Depleted API credits or inactive paid subscription." },
  { code: 403, phrase: "Forbidden", category: "4xx", rfc: "RFC 9110", summary: "The server understood the request and authenticated the user, but refuses to authorize it.", causes: "Insufficient RBAC scopes, IP allowlist blocks, or WAF rules." },
  { code: 404, phrase: "Not Found", category: "4xx", rfc: "RFC 9110", summary: "The origin server did not find a current representation for the target resource.", causes: "Incorrect URL path, deleted record, or hidden private resource." },
  { code: 405, phrase: "Method Not Allowed", category: "4xx", rfc: "RFC 9110", summary: "The HTTP method is known by the server but not supported for the target resource.", causes: "Sending `POST` to a read-only `GET` endpoint." },
  { code: 406, phrase: "Not Acceptable", category: "4xx", rfc: "RFC 9110", summary: "The server cannot produce a response matching the `Accept` headers sent by the client.", causes: "Unsupported `Accept` MIME type or language header." },
  { code: 407, phrase: "Proxy Authentication Required", category: "4xx", rfc: "RFC 9110", summary: "The client must first authenticate itself with an intermediary proxy.", causes: "Corporate HTTP proxy requiring `Proxy-Authorization` credentials." },
  { code: 408, phrase: "Request Timeout", category: "4xx", rfc: "RFC 9110", summary: "The server timed out waiting for the client to finish sending the request.", causes: "Slow network upload or idle keep-alive connection closed by server." },
  { code: 409, phrase: "Conflict", category: "4xx", rfc: "RFC 9110", summary: "The request could not be completed due to a conflict with the current state of the resource.", causes: "Duplicate unique key (e.g., email already exists) or optimistic locking version mismatch." },
  { code: 410, phrase: "Gone", category: "4xx", rfc: "RFC 9110", summary: "The resource is permanently no longer available and will not return.", causes: "Deprecated API endpoints or permanently removed pages." },
  { code: 411, phrase: "Length Required", category: "4xx", rfc: "RFC 9110", summary: "The server refuses to accept the request without a defined `Content-Length` header.", causes: "Uploading a body without `Content-Length` to a server disallowing chunked encoding." },
  { code: 412, phrase: "Precondition Failed", category: "4xx", rfc: "RFC 9110", summary: "One or more conditions in request headers (`If-Match`, `If-Unmodified-Since`) evaluated to false.", causes: "Concurrent edit protection via ETag mismatch." },
  { code: 413, phrase: "Content Too Large", category: "4xx", rfc: "RFC 9110", summary: "The request payload exceeds the size limits configured on the server or reverse proxy.", causes: "Large file uploads exceeding Nginx `client_max_body_size` or API gateway limits." },
  { code: 414, phrase: "URI Too Long", category: "4xx", rfc: "RFC 9110", summary: "The request target URI is longer than the server is willing to interpret.", causes: "Encoding huge payloads in `GET` query parameters instead of a `POST` body." },
  { code: 415, phrase: "Unsupported Media Type", category: "4xx", rfc: "RFC 9110", summary: "The payload format is not supported by the target resource.", causes: "Missing `Content-Type: application/json` header or unsupported file format." },
  { code: 416, phrase: "Range Not Satisfiable", category: "4xx", rfc: "RFC 9110", summary: "None of the byte ranges in the `Range` header overlap the resource length.", causes: "Requesting bytes past the end of a file." },
  { code: 417, phrase: "Expectation Failed", category: "4xx", rfc: "RFC 9110", summary: "The expectation in the `Expect` request header could not be met by the server.", causes: "Proxy or origin rejecting `Expect: 100-continue`." },
  { code: 418, phrase: "I'm a teapot", category: "4xx", rfc: "RFC 2324", summary: "The server refuses to brew coffee because it is permanently a teapot.", causes: "April Fools' HTCPCP Easter egg; sometimes used to reject automated bots." },
  { code: 421, phrase: "Misdirected Request", category: "4xx", rfc: "RFC 9110", summary: "The request was directed at a server that is not able to produce a response for the host.", causes: "HTTP/2 connection coalescing across mismatched TLS certificates." },
  { code: 422, phrase: "Unprocessable Content", category: "4xx", rfc: "RFC 9110", summary: "The request was syntactically valid, but contained semantic validation errors.", causes: "Valid JSON failing business rules or field validation (e.g., invalid email format)." },
  { code: 423, phrase: "Locked", category: "4xx", rfc: "RFC 4918", summary: "The target resource is currently locked.", causes: "WebDAV resource lock contention." },
  { code: 424, phrase: "Failed Dependency", category: "4xx", rfc: "RFC 4918", summary: "The request failed because a dependent previous action failed.", causes: "Chained WebDAV or transactional requests." },
  { code: 425, phrase: "Too Early", category: "4xx", rfc: "RFC 8470", summary: "The server is unwilling to risk processing a TLS 1.3 0-RTT early-data request that might be replayed.", causes: "Non-idempotent requests sent in TLS early data." },
  { code: 426, phrase: "Upgrade Required", category: "4xx", rfc: "RFC 9110", summary: "The server refuses to perform the request using the current protocol unless the client upgrades.", causes: "Requiring TLS or WebSocket protocol upgrades." },
  { code: 428, phrase: "Precondition Required", category: "4xx", rfc: "RFC 6585", summary: "The origin server requires the request to be conditional (e.g., include `If-Match`).", causes: "APIs enforcing optimistic concurrency control to prevent lost updates." },
  { code: 429, phrase: "Too Many Requests", category: "4xx", rfc: "RFC 6585", summary: "The user has sent too many requests in a given time window (rate limiting).", causes: "API rate limit exceeded; check the `Retry-After` response header." },
  { code: 431, phrase: "Request Header Fields Too Large", category: "4xx", rfc: "RFC 6585", summary: "The server refuses to process the request because its header fields are too large.", causes: "Bloated cookies or oversized JWTs in headers." },
  { code: 451, phrase: "Unavailable For Legal Reasons", category: "4xx", rfc: "RFC 7725", summary: "The server is denying access to the resource as a consequence of a legal demand.", causes: "DMCA takedowns, geo-blocking, or court-ordered censorship." },

  // 5xx Server Error
  { code: 500, phrase: "Internal Server Error", category: "5xx", rfc: "RFC 9110", summary: "The server encountered an unexpected condition that prevented it from fulfilling the request.", causes: "Unhandled application exception, database crash, or misconfigured server." },
  { code: 501, phrase: "Not Implemented", category: "5xx", rfc: "RFC 9110", summary: "The server does not support the functionality required to fulfill the request.", causes: "Unrecognized HTTP method or stubbed endpoint." },
  { code: 502, phrase: "Bad Gateway", category: "5xx", rfc: "RFC 9110", summary: "A gateway or reverse proxy received an invalid response from an upstream server.", causes: "Upstream app crashed, closed the connection early, or failed to start behind Nginx/ALB." },
  { code: 503, phrase: "Service Unavailable", category: "5xx", rfc: "RFC 9110", summary: "The server is currently unable to handle the request due to overload or maintenance.", causes: "Planned maintenance window, autoscaling lag, or exhausted worker pool." },
  { code: 504, phrase: "Gateway Timeout", category: "5xx", rfc: "RFC 9110", summary: "A gateway or proxy did not receive a timely response from the upstream server.", causes: "Slow database query or hung upstream service exceeding load balancer timeout." },
  { code: 505, phrase: "HTTP Version Not Supported", category: "5xx", rfc: "RFC 9110", summary: "The server does not support the major HTTP protocol version used in the request.", causes: "Legacy server receiving an unsupported HTTP version." },
  { code: 506, phrase: "Variant Also Negotiates", category: "5xx", rfc: "RFC 2295", summary: "Internal server configuration error in transparent content negotiation.", causes: "Circular variant reference in content negotiation config." },
  { code: 507, phrase: "Insufficient Storage", category: "5xx", rfc: "RFC 4918", summary: "The server cannot store the representation needed to complete the request.", causes: "Disk full or WebDAV storage quota exceeded." },
  { code: 508, phrase: "Loop Detected", category: "5xx", rfc: "RFC 5842", summary: "The server detected an infinite loop while processing a WebDAV request.", causes: "Circular symlinks or recursive bindings." },
  { code: 510, phrase: "Not Extended", category: "5xx", rfc: "RFC 2774", summary: "Further HTTP extensions to the request are required for the server to fulfill it.", causes: "Missing mandatory HTTP extension declarations." },
  { code: 511, phrase: "Network Authentication Required", category: "5xx", rfc: "RFC 6585", summary: "The client needs to authenticate to gain network access.", causes: "Hotel, airport, or coffee-shop captive Wi-Fi portals." },
];

const CATEGORY_INFO: Record<Category, { label: string; color: Color }> = {
  "1xx": { label: "1xx Informational", color: Color.Blue },
  "2xx": { label: "2xx Success", color: Color.Green },
  "3xx": { label: "3xx Redirection", color: Color.Purple },
  "4xx": { label: "4xx Client Error", color: Color.Orange },
  "5xx": { label: "5xx Server Error", color: Color.Red },
};

export default function HttpStatusCodes() {
  const [category, setCategory] = useState("all");

  const filtered = useMemo(() => {
    if (category === "all") return STATUS_CODES;
    return STATUS_CODES.filter((item) => item.category === category);
  }, [category]);

  return (
    <List
      isShowingDetail={true}
      searchBarPlaceholder="Search HTTP status code or phrase (e.g. 404, 429, timeout, gateway)..."
      searchBarAccessory={
        <List.Dropdown tooltip="Category" value={category} onChange={setCategory}>
          <List.Dropdown.Item title="All Categories (1xx–5xx)" value="all" />
          <List.Dropdown.Item title="1xx Informational" value="1xx" />
          <List.Dropdown.Item title="2xx Success" value="2xx" />
          <List.Dropdown.Item title="3xx Redirection" value="3xx" />
          <List.Dropdown.Item title="4xx Client Error" value="4xx" />
          <List.Dropdown.Item title="5xx Server Error" value="5xx" />
        </List.Dropdown>
      }
    >
      <List.Section title="HTTP Status Codes" subtitle={`${filtered.length} codes`}>
        {filtered.map((item) => {
          const meta = CATEGORY_INFO[item.category];
          const statusLine = `HTTP/1.1 ${item.code} ${item.phrase}`;
          const mdnUrl = `https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/${item.code}`;

          const markdown = [
            `# ${item.code} ${item.phrase}`,
            "",
            item.summary,
            "",
            "### Common Causes",
            item.causes,
            "",
            "### Example Status Line",
            "```http",
            statusLine,
            "```",
          ].join("\n");

          return (
            <List.Item
              key={item.code}
              id={String(item.code)}
              icon={{ source: Icon.Hashtag, tintColor: meta.color }}
              title={`${item.code} ${item.phrase}`}
              keywords={[String(item.code), item.phrase, item.category, item.rfc, item.summary, item.causes]}
              accessories={[{ tag: { value: item.category, color: meta.color } }]}
              detail={
                <List.Item.Detail
                  markdown={markdown}
                  metadata={
                    <List.Item.Detail.Metadata>
                      <List.Item.Detail.Metadata.Label title="Code" text={String(item.code)} />
                      <List.Item.Detail.Metadata.Label title="Reason Phrase" text={item.phrase} />
                      <List.Item.Detail.Metadata.TagList title="Category">
                        <List.Item.Detail.Metadata.TagList.Item
                          text={meta.label}
                          color={meta.color}
                        />
                      </List.Item.Detail.Metadata.TagList>
                      <List.Item.Detail.Metadata.Label title="Specification" text={item.rfc} />
                      <List.Item.Detail.Metadata.Separator />
                      <List.Item.Detail.Metadata.Link
                        title="MDN Docs"
                        text={`HTTP ${item.code}`}
                        target={mdnUrl}
                      />
                    </List.Item.Detail.Metadata>
                  }
                />
              }
              actions={
                <ActionPanel>
                  <Action.CopyToClipboard
                    title={`Copy Status Code (${item.code})`}
                    content={String(item.code)}
                  />
                  <Action.CopyToClipboard
                    title="Copy HTTP Status Header"
                    content={statusLine}
                    shortcut={{ modifiers: ["cmd"], key: "c" }}
                  />
                  <Action.CopyToClipboard
                    title="Copy Code & Phrase"
                    content={`${item.code} ${item.phrase}`}
                    shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                  />
                  <Action.OpenInBrowser
                    title="Open MDN Reference"
                    url={mdnUrl}
                    shortcut={{ modifiers: ["cmd"], key: "o" }}
                  />
                </ActionPanel>
              }
            />
          );
        })}
      </List.Section>
    </List>
  );
}
