import {
  ColorArea,
  ColorField,
  ColorPicker,
  ColorSlider,
  ColorSwatch,
  parseColor,
  type Color,
} from '@heroui/react';

interface ColorPickerFieldProps {
  label: string;
  value: Color;
  onChange: (color: Color) => void;
}

export { parseColor };
export type { Color };

export function ColorPickerField({ label, value, onChange }: ColorPickerFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <ColorPicker value={value} onChange={onChange}>
        <ColorPicker.Trigger className="flex items-center gap-2">
          <ColorSwatch size="lg" className="rounded-lg" />
          <span className="text-sm text-slate-600">{value.toString('hex')}</span>
        </ColorPicker.Trigger>
        <ColorPicker.Popover className="gap-2 p-3">
          <ColorArea
            aria-label="Área de cor"
            className="max-w-full"
            colorSpace="hsb"
            xChannel="saturation"
            yChannel="brightness"
          >
            <ColorArea.Thumb />
          </ColorArea>
          <ColorSlider
            aria-label="Matiz"
            channel="hue"
            colorSpace="hsb"
            className="px-1"
          >
            <ColorSlider.Track>
              <ColorSlider.Thumb />
            </ColorSlider.Track>
          </ColorSlider>
          <ColorField aria-label="Valor hexadecimal">
            <ColorField.Group variant="secondary">
              <ColorField.Prefix>
                <ColorSwatch size="xs" />
              </ColorField.Prefix>
              <ColorField.Input />
            </ColorField.Group>
          </ColorField>
        </ColorPicker.Popover>
      </ColorPicker>
    </div>
  );
}
