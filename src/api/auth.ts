export type ServerCredentials = {
  serverUrl: string;
  username: string;
  password: string;
};

type Hash = (value: string) => Promise<string>;

export type AuthParams = {
  u: string;
  s: string;
  t: string;
};

export async function createAuthParams(
  username: string,
  password: string,
  salt: string,
  hash: Hash,
): Promise<AuthParams> {
  return {
    u: username,
    s: salt,
    t: await hash(password + salt),
  };
}
