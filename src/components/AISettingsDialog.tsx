import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import type { ProfileDTO, UpdateProfileCommand } from '@/types';

interface AISettingsDialogProps {
  profile: ProfileDTO | null;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSave: (newSettings: UpdateProfileCommand) => void;
}

/**
 * Dialog for configuring AI settings
 * Allows user to adjust LLM model name and temperature
 */
export default function AISettingsDialog({
  profile,
  isOpen,
  onOpenChange,
  onSave,
}: AISettingsDialogProps) {
  const [llmName, setLlmName] = useState('');
  const [llmTemperature, setLlmTemperature] = useState(1.0);
  const [errors, setErrors] = useState<{ llmName?: string; llmTemperature?: string }>({});

  // Initialize form with profile data
  useEffect(() => {
    if (profile) {
      setLlmName(profile.llm_name);
      setLlmTemperature(profile.llm_temperature);
    }
  }, [profile]);

  const validateForm = (): boolean => {
    const newErrors: { llmName?: string; llmTemperature?: string } = {};

    if (!llmName.trim()) {
      newErrors.llmName = 'Nazwa modelu jest wymagana';
    }

    if (llmTemperature < 0.0 || llmTemperature > 2.0) {
      newErrors.llmTemperature = 'Temperatura musi być w zakresie 0.0 - 2.0';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (!validateForm()) return;

    const command: UpdateProfileCommand = {
      llm_name: llmName,
      llm_temperature: llmTemperature,
    };

    onSave(command);
    onOpenChange(false);
  };

  if (!profile) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Ustawienia AI</DialogTitle>
          <DialogDescription>
            Dostosuj parametry modelu językowego dla lepszych wyników.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          {/* LLM Name */}
          <div className="grid gap-2">
            <Label htmlFor="llm-name">
              Nazwa modelu
            </Label>
            <Input
              id="llm-name"
              value={llmName}
              onChange={(e) => setLlmName(e.target.value)}
              placeholder="np. gpt-4"
            />
            {errors.llmName && (
              <p className="text-sm text-destructive">{errors.llmName}</p>
            )}
          </div>

          {/* LLM Temperature */}
          <div className="grid gap-2">
            <Label htmlFor="llm-temperature">
              Temperatura: {llmTemperature.toFixed(2)}
            </Label>
            <Slider
              id="llm-temperature"
              min={0}
              max={2}
              step={0.1}
              value={[llmTemperature]}
              onValueChange={(values) => setLlmTemperature(values[0])}
            />
            <p className="text-sm text-muted-foreground">
              Niższe wartości = bardziej deterministyczne odpowiedzi
            </p>
            {errors.llmTemperature && (
              <p className="text-sm text-destructive">{errors.llmTemperature}</p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Anuluj
          </Button>
          <Button onClick={handleSave}>
            Zapisz zmiany
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

