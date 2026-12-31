"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CLIENT_TYPE_LABELS,
  COMMUNE_COMBOBOX_OPTIONS,
} from "@/components/shared/domain-meta";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { Drawer } from "@/components/ui/drawer";
import { Field, SegmentedControl, TextInput } from "@/components/ui/primitives";
import { useApp } from "@/contexts/app-context";
import type { ClientType } from "@/domain/types";
import { clientInputSchema, extractFieldErrors } from "@/lib/validation";

export function ClientDrawer() {
  const router = useRouter();
  const {
    snapshot,
    drawer,
    closeDrawer,
    openDrawer,
    pendingProjectDraft,
    setPendingProjectDraft,
    createClient,
    updateClient,
    showToast,
  } = useApp();

  const isOpen = drawer?.type === "client";
  const editingClient = drawer?.editId
    ? snapshot.clients.find((c) => c.id === drawer.editId)
    : undefined;
  const isEditing = Boolean(editingClient);
  const returnToProject = Boolean(
    !isEditing && drawer?.returnToProject && pendingProjectDraft
  );

  const [kind, setKind] = React.useState<ClientType>(
    () => editingClient?.kind ?? "particular"
  );
  const [fullName, setFullName] = React.useState(
    () => editingClient?.fullName ?? drawer?.prefillClientName ?? ""
  );
  const [rut, setRut] = React.useState(() => editingClient?.rut ?? "");
  const [phone, setPhone] = React.useState(() => editingClient?.phone ?? "");
  const [email, setEmail] = React.useState(() => editingClient?.email ?? "");
  const [address, setAddress] = React.useState(
    () => editingClient?.address ?? ""
  );
  const [commune, setCommune] = React.useState(
    () => editingClient?.commune ?? ""
  );
  const [notes, setNotes] = React.useState(() => editingClient?.notes ?? "");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);

  const handleBackToProject = () => {
    if (!pendingProjectDraft) {
      closeDrawer();
      return;
    }
    openDrawer("project", { clientId: pendingProjectDraft.clientId });
  };

  const handleSave = async (andCreateProject: boolean) => {
    const parsed = clientInputSchema.safeParse({
      kind,
      fullName,
      rut,
      phone,
      email,
      address,
      commune,
      notes,
    });

    if (!parsed.success) {
      setErrors(extractFieldErrors(parsed.error));
      return;
    }

    setSaving(true);
    try {
      if (editingClient) {
        await updateClient(editingClient.id, parsed.data);
        closeDrawer();
        showToast("Cliente actualizado");
        return;
      }

      const created = await createClient(parsed.data);

      if (returnToProject && pendingProjectDraft) {
        const isContractor = created.kind === "contratista";
        setPendingProjectDraft({
          ...pendingProjectDraft,
          clientId: created.id,
          address: isContractor ? "" : created.address,
          commune: isContractor ? "" : created.commune,
        });
        openDrawer("project", { clientId: created.id });
        showToast(`Cliente ${created.fullName} creado`);
        return;
      }

      if (andCreateProject) {
        openDrawer("project", { clientId: created.id });
        showToast(`Cliente ${created.fullName} creado`);
        router.push(`/clientes/${created.id}`);
      } else {
        closeDrawer();
        showToast(`Cliente ${created.fullName} creado`);
        router.push(`/clientes/${created.id}`);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open={isOpen}
      title={isEditing ? "Editar cliente" : "Nuevo cliente"}
      onClose={closeDrawer}
      widthClass="max-w-[480px]"
      actions={
        isEditing ? (
          <>
            <Button variant="ghost" onClick={closeDrawer}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              disabled={saving}
              onClick={() => handleSave(false)}
            >
              Guardar cambios
            </Button>
          </>
        ) : returnToProject ? (
          <>
            <Button variant="ghost" onClick={handleBackToProject}>
              Volver
            </Button>
            <Button
              variant="primary"
              disabled={saving}
              onClick={() => handleSave(false)}
            >
              Guardar y continuar
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={closeDrawer}>
              Cancelar
            </Button>
            <Button
              variant="outline"
              disabled={saving}
              onClick={() => handleSave(true)}
            >
              Guardar y crear proyecto
            </Button>
            <Button
              variant="primary"
              disabled={saving}
              onClick={() => handleSave(false)}
            >
              Guardar
            </Button>
          </>
        )
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <div className="block text-xs font-medium mb-1.5">Tipo</div>
          <SegmentedControl
            value={kind}
            onChange={setKind}
            options={[
              { value: "particular", label: CLIENT_TYPE_LABELS.particular },
              { value: "contratista", label: CLIENT_TYPE_LABELS.contratista },
            ]}
          />
        </div>

        <div className="sm:col-span-2">
          <Field
            id="cl-name"
            label="Nombre o razón social"
            error={errors.fullName}
          >
            <TextInput
              id="cl-name"
              autoFocus
              value={fullName}
              invalid={Boolean(errors.fullName)}
              placeholder="Jorge Benites"
              onChange={(e) => {
                setFullName(e.target.value);
                setErrors((prev) => ({ ...prev, fullName: "" }));
              }}
            />
          </Field>
        </div>

        <Field id="cl-rut" label="RUT" optional>
          <TextInput
            id="cl-rut"
            value={rut}
            placeholder="14.823.410-5"
            onChange={(e) => setRut(e.target.value)}
            className="tabular-nums"
          />
        </Field>

        <Field id="cl-phone" label="Teléfono" optional error={errors.phone}>
          <TextInput
            id="cl-phone"
            inputMode="tel"
            value={phone}
            invalid={Boolean(errors.phone)}
            placeholder="+56 9 1234 5678"
            onChange={(e) => {
              setPhone(e.target.value);
              setErrors((prev) => ({ ...prev, phone: "" }));
            }}
          />
        </Field>

        <div className="sm:col-span-2">
          <Field id="cl-email" label="Correo" optional error={errors.email}>
            <TextInput
              id="cl-email"
              type="email"
              value={email}
              invalid={Boolean(errors.email)}
              placeholder="nombre@correo.com"
              onChange={(e) => {
                setEmail(e.target.value);
                setErrors((prev) => ({ ...prev, email: "" }));
              }}
            />
          </Field>
        </div>

        <div className="sm:col-span-2">
          <Field id="cl-address" label="Dirección" optional error={errors.address}>
            <TextInput
              id="cl-address"
              value={address}
              invalid={Boolean(errors.address)}
              placeholder="Calle, número, depto o casa"
              onChange={(e) => {
                setAddress(e.target.value);
                setErrors((prev) => ({ ...prev, address: "" }));
              }}
            />
          </Field>
        </div>

        <Field id="cl-commune" label="Comuna" optional error={errors.commune}>
          <Combobox
            id="cl-commune"
            value={commune}
            displayValue={commune}
            options={COMMUNE_COMBOBOX_OPTIONS}
            placeholder="Buscar comuna..."
            invalid={Boolean(errors.commune)}
            onSelect={(opt) => {
              setCommune(opt.id);
              setErrors((prev) => ({ ...prev, commune: "" }));
            }}
            onClear={() => setCommune("")}
          />
        </Field>

        <Field id="cl-notes" label="Referencia" optional>
          <TextInput
            id="cl-notes"
            value={notes}
            placeholder="Portón negro, timbre 2"
            onChange={(e) => setNotes(e.target.value)}
          />
        </Field>
      </div>
    </Drawer>
  );
}
