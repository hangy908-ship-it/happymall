import { productName } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import ColorButton from "./ColorButton";
import { useSkin } from "./skin";

export default function SelectedColor({
  selectedColor,
  updateBetDetails,
}: {
  selectedColor: string;
  updateBetDetails: (key: string, value: string) => void;
}) {
  const skin = useSkin();
  const lang = useStore((state) => state.lang);
  const options = [
    { id: "red", product: skin.red, mark: "x2" },
    { id: "white", product: skin.white, mark: "x14" },
    { id: "gray", product: skin.gray, mark: "x2" },
  ] as const;
  return (
    <div>
      <p className="text-sm font-medium">选择</p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {options.map((option) => (
          <ColorButton
            key={option.id}
            selected={selectedColor === option.id}
            onClick={() => updateBetDetails("selectedColor", option.id)}
          >
            <img src={option.product.image} alt="" className="mx-auto size-6 object-contain" />
            <span className="mt-1 block truncate">{productName(option.product, lang)}</span>
            <span className="mt-0.5 block tabular-nums text-muted">{option.mark}</span>
          </ColorButton>
        ))}
      </div>
    </div>
  );
}
