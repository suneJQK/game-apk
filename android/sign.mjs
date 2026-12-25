// node sign.mjs <in.apk> <out.apk>. Tạo khoá key.pem/cert.pem ở lần chạy đầu.
import fs from 'node:fs'; import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url';
const req = createRequire(process.cwd() + '/'), forge = req('node-forge');
const { ApkSigner, SigningKey } = await import(pathToFileURL(process.cwd() + '/node_modules/apk_sign_ts/dist/index.js'));
const [, me, src, out] = process.argv, dir = me.replace(/[^/]*$/, ''), K = dir + 'key.pem', C = dir + 'cert.pem';
if (!fs.existsSync(K)) {
  const k = forge.pki.rsa.generateKeyPair(2048), c = forge.pki.createCertificate(); c.publicKey = k.publicKey; c.serialNumber = '01';
  c.validity.notBefore = new Date(); c.validity.notAfter = new Date(Date.now() + 30 * 365 * 864e5);
  const a = [{ name: 'commonName', value: 'Bat Hoang Luc Offline' }]; c.setSubject(a); c.setIssuer(a); c.sign(k.privateKey, forge.md.sha256.create());
  fs.writeFileSync(K, forge.pki.privateKeyInfoToPem(forge.pki.wrapRsaPrivateKey(forge.pki.privateKeyToAsn1(k.privateKey))), { mode: 0o600 }); fs.writeFileSync(C, forge.pki.certificateToPem(c));
}
const { signedApk } = await new ApkSigner({ signingKey: SigningKey.fromPEM(fs.readFileSync(K, 'utf8'), fs.readFileSync(C, 'utf8')) }).sign(new Uint8Array(fs.readFileSync(src)));
fs.writeFileSync(out, signedApk);
