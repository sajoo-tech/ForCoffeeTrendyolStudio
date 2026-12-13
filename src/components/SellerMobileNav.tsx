"use client";

import { useRef } from "react";
import { ChevronRight, Gauge, House, Menu, MessageCircle, Package, ShoppingBag, X, type LucideIcon } from "lucide-react";

const primaryTabs = [
  { label: "Ürün", tab: "Ürünler", icon: Package },
  { label: "Sipariş", tab: "Siparişler", icon: ShoppingBag },
  { label: "Soru", tab: "Müşteri Soruları", icon: MessageCircle },
];

export default function SellerMobileNav({ activeTab, items, onNavigate }: {
  activeTab: string;
  items: readonly (readonly [string, LucideIcon])[];
  onNavigate: (tab: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const overview = activeTab === "Genel Bakış";
  const business = activeTab === "İşletme Merkezi";
  const menuActive = !overview && !business && !primaryTabs.some(({ tab }) => tab === activeTab);

  return (
    <>
      <nav className="sellerMobileNav" aria-label="Mobil panel menüsü">
        <button type="button" className="sellerDockEdge" aria-label="Genel Bakış" aria-current={overview ? "page" : undefined} onClick={() => onNavigate("Genel Bakış")}>
          <House size={21} aria-hidden="true" />
        </button>
        <div className="sellerDockGroup">
          {primaryTabs.map(({ label, tab, icon: Icon }) => (
            <button key={tab} type="button" aria-label={tab} aria-current={activeTab === tab ? "page" : undefined} onClick={() => onNavigate(tab)}>
              <Icon size={19} aria-hidden="true" />{label}
            </button>
          ))}
          <button type="button" aria-haspopup="dialog" aria-controls="seller-mobile-menu" data-active={menuActive || undefined} onClick={() => dialog.current?.showModal()}>
            <Menu size={20} aria-hidden="true" />Menü
          </button>
        </div>
        <button type="button" className="sellerDockEdge sellerDockBusiness" aria-label="İşletme Merkezi" aria-current={business ? "page" : undefined} onClick={() => onNavigate("İşletme Merkezi")}>
          <Gauge size={22} aria-hidden="true" />
        </button>
      </nav>
      <dialog ref={dialog} id="seller-mobile-menu" className="sellerMenuDialog" aria-labelledby="seller-mobile-menu-title">
        <div className="sellerMenuHeading">
          <h2 id="seller-mobile-menu-title">Panel menüsü</h2>
          <button type="button" aria-label="Menüyü kapat" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true" /></button>
        </div>
        <nav aria-label="Tüm panel bölümleri" className="sellerMenuList">
          {items.map(([tab, Icon]) => (
            <button key={tab} type="button" aria-current={activeTab === tab ? "page" : undefined} onClick={() => { dialog.current?.close(); onNavigate(tab); }}>
              <Icon size={19} aria-hidden="true" /><span>{tab}</span><ChevronRight size={16} aria-hidden="true" />
            </button>
          ))}
        </nav>
      </dialog>
    </>
  );
}
