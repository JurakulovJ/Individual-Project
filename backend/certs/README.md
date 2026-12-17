# Extra CA certificates (optional)

Some networks (universities, offices) inspect HTTPS traffic with a firewall such as
Fortinet/FortiGate, which re-signs connections with its own certificate. Calls from the
backend to external APIs (e.g. SerpApi) then fail with `CERTIFICATE_VERIFY_FAILED`.

To fix it, export the firewall's root certificate in PEM format and save it here
with a `.crt` extension. The Docker image adds every `*.crt` file in this folder to its
trusted certificates at build time. Then rebuild: `docker compose up -d --build backend`.

Export on Windows (PowerShell), replacing the thumbprint with your certificate's:

```powershell
$c = Get-Item Cert:\CurrentUser\Root\<THUMBPRINT>
"-----BEGIN CERTIFICATE-----`n" + [Convert]::ToBase64String($c.RawData, 'InsertLineBreaks') +
  "`n-----END CERTIFICATE-----" | Set-Content -Encoding ascii backend\certs\my-network-ca.crt
```

`*.crt` files here are git-ignored: they belong to your network, not to the project.
When running the backend without Docker, no export is needed: it already trusts the
certificates installed in your operating system (via `truststore`).
