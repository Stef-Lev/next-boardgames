import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import Button, { ButtonLink } from "../../components/shared/Button/Button";
import Card from "../../components/shared/Card/Card";
import Dialog from "../../components/shared/Dialog/Dialog";
import Select from "../../components/shared/FormControls/Select";
import TextField from "../../components/shared/FormControls/TextField";
import { Heading, Text } from "../../components/shared/Typography/Typography";
import { messages } from "../../i18n/messages";
import styles from "./Primitives.stories.module.css";

const copy = messages.shared.examples;

const meta = {
  title: "Main elements/Components",
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div style={{ minHeight: "100vh", padding: "var(--ui-space-24)", background: "var(--ui-color-background)", color: "var(--ui-color-text)", fontFamily: "var(--ui-font-body)" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function FormDemo() {
  const [name, setName] = useState("");
  const [difficulty, setDifficulty] = useState("easy");
  return (
    <div style={{ display: "grid", gap: "var(--ui-space-20)", maxWidth: 360 }}>
      <TextField label={copy.playerName} value={name} onChange={(event) => setName(event.currentTarget.value)}
        hint={copy.nameHint} placeholder={copy.namePlaceholder} />
      <Select label={copy.difficulty} value={difficulty} onChange={(event) => setDifficulty(event.currentTarget.value)}>
        <option value="easy">{messages.yahtzee.cpu.easy}</option>
        <option value="medium">{messages.yahtzee.cpu.medium}</option>
        <option value="hard">{messages.yahtzee.cpu.hard}</option>
      </Select>
    </div>
  );
}

function DialogDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>{copy.openDialog}</Button>
      <Dialog open={open} title={messages.connect4.panel.newGameTitle} description={messages.connect4.panel.newGameDescription}
        onClose={() => setOpen(false)} actions={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>{messages.connect4.panel.cancel}</Button>
            <Button onClick={() => setOpen(false)}>{messages.connect4.panel.confirmNew}</Button>
          </>
        } />
    </>
  );
}

export const Buttons: Story = {
  render: () => <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--ui-space-12)" }}>
    <Button onClick={fn()}>{copy.primary}</Button>
    <Button variant="secondary" onClick={fn()}>{copy.secondary}</Button>
    <Button variant="text" onClick={fn()}>{copy.text}</Button>
    <Button disabled>{copy.disabled}</Button>
    <ButtonLink href="/">{copy.link}</ButtonLink>
  </div>,
};
export const FormControls: Story = { render: () => <FormDemo /> };
export const Validation: Story = {
  render: () => <div style={{ display: "grid", gap: "var(--ui-space-20)", maxWidth: 360 }}>
    <TextField label={copy.playerName} defaultValue="" required error={copy.nameError} />
    <Select label={copy.game} defaultValue="" required error={copy.gameError}>
      <option value="">{copy.chooseOne}</option><option value="othello">{messages.othello.name}</option>
    </Select>
    <TextField label={copy.roomCode} value="ABC12" disabled readOnly />
  </div>,
};
export const Cards: Story = {
  render: () => <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--ui-space-16)" }}>
    <Card><Heading level={2}>{copy.darkCard}</Heading><Text>{copy.gather}</Text></Card>
    <Card variant="light"><Heading level={2}>{copy.lightCard}</Heading><Text>{copy.chooseNext}</Text></Card>
  </div>,
};
export const Typography: Story = {
  render: () => <div style={{ display: "grid", gap: "var(--ui-space-12)" }}>
    <Text variant="eyebrow">{copy.gameNight}</Text>
    <Heading level={1}>{copy.chooseGame}</Heading>
    <Text>{copy.playClassic}</Text>
    <Text variant="caption">{copy.available}</Text>
  </div>,
};
export const ConfirmationDialog: Story = { render: () => <DialogDemo /> };
export const CustomClassName: Story = {
  render: () => <div style={{ display: "grid", justifyItems: "start", gap: "var(--ui-space-16)" }}>
    <Heading className={styles.customHeading}>{copy.customStyles}</Heading>
    <Button className={styles.customButton} onClick={fn()}>{copy.customButton}</Button>
  </div>,
};
