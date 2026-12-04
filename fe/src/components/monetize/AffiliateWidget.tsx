import Image from "next/image";
import { recommendedProducts } from "@/lib/mock-data";
import { formatVnd } from "@/lib/format";

type AffiliateWidgetProps = {
  vehicleType: "oto" | "xemay";
};

export function AffiliateWidget({ vehicleType }: AffiliateWidgetProps) {
  const products = recommendedProducts(vehicleType);

  return (
    <section className="section alt" style={{ padding: 0 }}>
      <div className="section-header">
        <div>
          <p className="eyebrow">Affiliate Shopee</p>
          <h2>Sản phẩm an toàn giao thông phù hợp</h2>
        </div>
      </div>
      <div className="grid four">
        {products.map((product) => (
          <a
            key={product.id}
            className="product-card"
            href={product.affiliateUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
          >
            <Image src={product.imageUrl} alt={product.name} width={600} height={360} />
            <h3>{product.name}</h3>
            <p className="muted">{product.category}</p>
            <strong>{formatVnd(product.price)}</strong>
          </a>
        ))}
      </div>
    </section>
  );
}
