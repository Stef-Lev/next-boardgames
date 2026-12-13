import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import Button, { ButtonLink } from "../../components/shared/Button/Button";
import Card from "../../components/shared/Card/Card";
import Dialog from "../../components/shared/Dialog/Dialog";
import Select from "../../components/shared/FormControls/Select";
import TextField from "../../components/shared/FormControls/TextField";
import { Heading, Text } from "../../components/shared/Typography/Typography";
import styles from "./Primitives.stories.module.css";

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
      <TextField label="Player name" value={name} onChange={(event) => setName(event.currentTarget.value)}
        hint="This name is shown to your opponent." placeholder="Enter your name" />
      <Select label="Difficulty" value={difficulty} onChange={(event) => setDifficulty(event.currentTarget.value)}>
        <option value="easy">Easy</option>
        <option value="medium">Medium</option>
        <option value="hard">Hard</option>
      </Select>
    </div>
  );
}

function DialogDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open dialog</Button>
      <Dialog open={open} title="Start a new game?" description="Your current game will be discarded."
        onClose={() => setOpen(false)} actions={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>Keep playing</Button>
            <Button onClick={() => setOpen(false)}>Start new game</Button>
          </>
        } />
    </>
  );
}

export const Buttons: Story = {
  render: () => <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--ui-space-12)" }}>
    <Button onClick={fn()}>Primary</Button>
    <Button variant="secondary" onClick={fn()}>Secondary</Button>
    <Button variant="text" onClick={fn()}>Text</Button>
    <Button disabled>Disabled</Button>
    <ButtonLink href="/">Link</ButtonLink>
  </div>,
};
export const FormControls: Story = { render: () => <FormDemo /> };
export const Validation: Story = {
  render: () => <div style={{ display: "grid", gap: "var(--ui-space-20)", maxWidth: 360 }}>
    <TextField label="Player name" defaultValue="" required error="Enter a player name." />
    <Select label="Game" defaultValue="" required error="Choose a game.">
      <option value="">Choose one</option><option value="othello">Othello</option>
    </Select>
    <TextField label="Room code" value="ABC12" disabled readOnly />
  </div>,
};
export const Cards: Story = {
  render: () => <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--ui-space-16)" }}>
    <Card><Heading level={2}>Dark card</Heading><Text>Gather around the board.</Text></Card>
    <Card variant="light"><Heading level={2}>Light card</Heading><Text>Choose your next game.</Text></Card>
  </div>,
};
export const Typography: Story = {
  render: () => <div style={{ display: "grid", gap: "var(--ui-space-12)" }}>
    <Text variant="eyebrow">Game night</Text>
    <Heading level={1}>Choose a game</Heading>
    <Text>Play a classic with friends.</Text>
    <Text variant="caption">Available games will appear here.</Text>
  </div>,
};
export const ConfirmationDialog: Story = { render: () => <DialogDemo /> };
export const CustomClassName: Story = {
  render: () => <div style={{ display: "grid", justifyItems: "start", gap: "var(--ui-space-16)" }}>
    <Heading className={styles.customHeading}>Custom styles</Heading>
    <Button className={styles.customButton} onClick={fn()}>Customized button</Button>
  </div>,
};
