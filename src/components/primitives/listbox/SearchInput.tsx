import { useState } from "react";
import { SearchField } from "react-aria-components";

import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/csr/MagnifyingGlass";

import { hasFinePointer } from "../../../utils/pointer";
import { FieldGroup } from "../field/FieldGroup";
import { FieldIcon } from "../field/FieldIcon";
import { Input } from "../field/Input";

export type SearchInputProps = {
  /** Nome acessível da busca. */
  "aria-label"?: string;
  /** Texto exibido quando a busca está vazia. */
  placeholder?: string;
};

/**
 * Busca no topo do popover do Select quando `isSearchable`. Recebe o foco ao abrir só com mouse: em
 * toque, o foco abriria o teclado virtual e deslocaria a tela; o usuário toca na busca quando
 * quiser.
 */
export function SearchInput({
  "aria-label": ariaLabel = "Buscar opção",
  placeholder = "Buscar",
}: SearchInputProps) {
  const [autoFocusSearch] = useState(hasFinePointer);

  return (
    <SearchField
      aria-label={ariaLabel}
      // oxlint-disable-next-line jsx-a11y/no-autofocus -- Autocomplete: com mouse, a busca recebe o foco ao abrir o popover do Select.
      autoFocus={autoFocusSearch}
      className="group/field mb-1 min-w-0"
    >
      <FieldGroup size="sm">
        <FieldIcon>
          <MagnifyingGlassIcon />
        </FieldIcon>
        <Input placeholder={placeholder} />
      </FieldGroup>
    </SearchField>
  );
}
