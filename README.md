# For Coffee Trendyol Store Studio

Independent store operations and creative management studio for For Coffee.

## Project boundaries
- This repository is independent from `ForCoffeeWeb`.
- Supabase project: `ForCoffeeTrendyolStudio` (`wzbblmshtdfyvnfjeedi`, Frankfurt region).
- Deployment platform: Vercel.

## Planned capabilities
- Trendyol product and order synchronization through server-side API routes.
- Product content, pricing, stock and asset management.
- AI command workflow: inspect, preview proposed changes, then apply only after explicit approval.
- Audit logs for operational changes.

## Environment variables
Configure secrets in Vercel Project Settings → Environment Variables. Never commit API credentials.

Required Trendyol variables:
- `TRENDYOL_SUPPLIER_ID`
- `TRENDYOL_API_KEY`
- `TRENDYOL_API_SECRET`

Supabase variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`


## Yönetici erişimi ve güvenlik kurulumu

Uygulama yönetim ekranlarını ve tüm `/api/*` uç noktalarını tek yönetici oturumuyla korur. Dağıtımdan önce Vercel projesinde **Settings → Environment Variables** bölümüne şu iki değişkeni ekleyin:

- `ADMIN_PASSWORD`: En az 16 karakterli, benzersiz yönetici parolası. Bu değeri GitHub'a veya istemci tarafı koda yazmayın.
- `ADMIN_SESSION_SECRET`: En az 32 karakterli, rastgele imza anahtarı. Yerel terminalde `openssl rand -base64 48` komutuyla üretilebilir.

Her iki değişkeni Production, Preview ve Development ortamlarından hangilerinde erişim istiyorsanız o ortamlara ekleyin ve yeniden dağıtım yapın. Yönetici oturumu 8 saat geçerlidir; oturum çerezi HttpOnly, SameSite=Strict ve Production'da Secure olarak ayarlanır. Girişte örnek uygulama belleğinde IP başına 15 dakikada en fazla 5 başarısız deneme uygulanır; sunucusuz dağıtımlarda bu sınır örnekler arasında ortak değildir. Ek koruma için Vercel Firewall / rate limiting kullanın.

**Önemli:** Değişkenleri GitHub deposuna, README dışındaki örnek dosyalara veya tarayıcıya açık `NEXT_PUBLIC_*` değişkenlerine koymayın. Şifreyi sohbet üzerinden paylaşmayın.
