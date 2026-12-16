# Client recipes

Read the key from configuration. Never commit it. All examples use the base URL `https://api.vibetool.org/api/v1` and a small helper that checks `ok` and turns the plan-limit and rate-limit answers into clear errors.

## Expo / React Native (TypeScript)

```ts
// lib/api.ts
const BASE = 'https://api.vibetool.org/api/v1';
import Constants from 'expo-constants';
const KEY = Constants.expoConfig?.extra?.vtApiKey as string; // set in app.config.js; a client key: see "A key inside a mobile app" in SKILL.md

export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string, public limit?: string) { super(message); }
}

let userToken: string | null = null; // keep it in expo-secure-store and load it at start
export const setUserToken = (t: string | null) => { userToken = t; };

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(BASE + path, {
    ...init,
    headers: {
      'X-API-Key': KEY,
      ...(userToken ? { 'X-User-Token': userToken } : {}),
      ...(init.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.ok === false) {
    if (res.status === 402) throw new ApiError(402, 'Your plan limit is reached. Reading still works.', body.code, body.limit);
    if (res.status === 429) throw new ApiError(429, 'Too many requests. Try again in a minute.');
    throw new ApiError(res.status, body.error ?? 'Request failed');
  }
  return body as T;
}

export type Item = { id: number; title: string; qty: number; done: 0 | 1 };
export const items = {
  list: (q = '') => call<{ data: Item[]; meta: { total: number } }>(`/db/items?limit=50${q}`),
  add: (data: Partial<Item>) => call<{ data: Item; id: string }>('/db/items', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: Partial<Item>) => call<{ data: Item }>(`/db/items/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  remove: (id: number) => call<{ deleted: number }>(`/db/items/${id}`, { method: 'DELETE' }),
};

export async function login(email: string, password: string) {
  const r = await call<{ token: string; user: { id: number; email: string } }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  setUserToken(r.token);
  return r.user;
}

export async function upload(uri: string, name: string, type: string, isPublic = true) {
  const form = new FormData();
  form.append('file', { uri, name, type } as any);
  if (isPublic) form.append('public', '1');
  return call<{ filename: string; public_url: string | null }>('/storage', { method: 'POST', body: form });
}
```
Show a public file with `https://api.vibetool.org${public_url}` in `<Image source={{ uri }} />`. A private file needs the key header or a signed link from `GET /storage/{file}/signed-url`.

## Flutter (Dart, `package:http`)

```dart
// lib/services/api.dart
import 'dart:convert';
import 'package:http/http.dart' as http;

const _base = 'https://api.vibetool.org/api/v1';
const _key = String.fromEnvironment('VT_KEY'); // flutter run --dart-define=VT_KEY=vt_...

class ApiException implements Exception {
  final int status; final String message; final String? code;
  ApiException(this.status, this.message, [this.code]);
  @override String toString() => message;
}

class Api {
  String? userToken;
  Map<String, String> get _headers => {
        'X-API-Key': _key,
        'Content-Type': 'application/json',
        if (userToken != null) 'X-User-Token': userToken!,
      };

  Future<Map<String, dynamic>> _send(Future<http.Response> Function() run) async {
    final res = await run();
    final body = jsonDecode(res.body.isEmpty ? '{}' : res.body) as Map<String, dynamic>;
    if (res.statusCode >= 400 || body['ok'] == false) {
      if (res.statusCode == 402) throw ApiException(402, 'Your plan limit is reached. Reading still works.', body['code'] as String?);
      if (res.statusCode == 429) throw ApiException(429, 'Too many requests. Try again in a minute.');
      throw ApiException(res.statusCode, (body['error'] ?? 'Request failed').toString());
    }
    return body;
  }

  Future<List<dynamic>> list(String table, {Map<String, String> query = const {}}) async =>
      (await _send(() => http.get(Uri.parse('$_base/db/$table').replace(queryParameters: {'limit': '50', ...query}), headers: _headers)))['data'];
  Future<Map<String, dynamic>> add(String table, Map<String, dynamic> data) =>
      _send(() => http.post(Uri.parse('$_base/db/$table'), headers: _headers, body: jsonEncode(data)));
  Future<Map<String, dynamic>> update(String table, int id, Map<String, dynamic> data) =>
      _send(() => http.patch(Uri.parse('$_base/db/$table/$id'), headers: _headers, body: jsonEncode(data)));
  Future<Map<String, dynamic>> remove(String table, int id) =>
      _send(() => http.delete(Uri.parse('$_base/db/$table/$id'), headers: _headers));
}
```
Upload with `http.MultipartRequest('POST', Uri.parse('$_base/storage'))`, the `X-API-Key` header, `request.files.add(await http.MultipartFile.fromPath('file', path))` and `request.fields['public'] = '1'`.

## Kotlin (Android, OkHttp + kotlinx.serialization)

```kotlin
object Api {
    private const val BASE = "https://api.vibetool.org/api/v1"
    private val client = OkHttpClient()
    private val json = "application/json".toMediaType()
    var userToken: String? = null

    private fun request(path: String) = Request.Builder().url("$BASE$path")
        .header("X-API-Key", BuildConfig.VT_API_KEY) // put VT_API_KEY in local.properties, expose it with buildConfigField
        .apply { userToken?.let { header("X-User-Token", it) } }

    fun call(builder: Request.Builder): JSONObject {
        client.newCall(builder.build()).execute().use { res ->
            val body = JSONObject(res.body?.string().takeUnless { it.isNullOrBlank() } ?: "{}")
            if (!res.isSuccessful || !body.optBoolean("ok", true)) {
                when (res.code) {
                    402 -> throw ApiException(402, "Your plan limit is reached. Reading still works.")
                    429 -> throw ApiException(429, "Too many requests. Try again in a minute.")
                    else -> throw ApiException(res.code, body.optString("error", "Request failed"))
                }
            }
            return body
        }
    }

    fun list(table: String, query: String = "") = call(request("/db/$table?limit=50$query").get())
    fun add(table: String, data: JSONObject) = call(request("/db/$table").post(data.toString().toRequestBody(json)))
    fun update(table: String, id: Int, data: JSONObject) = call(request("/db/$table/$id").patch(data.toString().toRequestBody(json)))
    fun remove(table: String, id: Int) = call(request("/db/$table/$id").delete())
}
class ApiException(val status: Int, message: String) : Exception(message)
```
Run calls off the main thread (coroutines with `Dispatchers.IO`).

## Website or Next.js (server side, key stays secret)

```ts
// app/api/items/route.ts (Next.js App Router): the browser calls /api/items, only the server knows the key
const BASE = 'https://api.vibetool.org/api/v1';
const headers = { 'X-API-Key': process.env.VIBETOOL_API_KEY!, 'Content-Type': 'application/json' };

export async function GET() {
  const r = await fetch(`${BASE}/db/items?limit=50`, { headers, cache: 'no-store' });
  return Response.json(await r.json(), { status: r.status });
}
export async function POST(req: Request) {
  const r = await fetch(`${BASE}/db/items`, { method: 'POST', headers, body: await req.text() });
  return Response.json(await r.json(), { status: r.status });
}
```
For a plain browser app with no server, the key is visible in the page: use it only with ownership mode and a rate limit, and never for admin-only data.
