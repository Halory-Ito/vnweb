# General Settings

## Why These Settings Are App-Wide

General settings cover habits that apply across the app. Spoiler protection helps preserve surprises, Magpie helps scale certain Windows game windows, and the local network address lets you reach the library from another device on the same network.

For example, if only one older game needs Magpie, configure that game separately. To look up a walkthrough on another device, use the same library hosted on the PC running vnweb.

Open **Settings → General** to change the app name and icon, enable spoiler protection, or launch Magpie with your games.

## Change the Name or Icon

1. Enter the name you want under **App Name**, then save.
2. Under **App Icon**, choose or replace the icon with an image from your PC.
3. Use the reset control next to the relevant setting to restore its default.

## Enable Spoiler Protection

Turn on spoiler protection under **General**. While reading a walkthrough, open the route and ending you are following. See [Walkthroughs and Routes](./walkthroughs) to check progress across routes.

## Launch Magpie with a Game

If you have Magpie installed, enable launching it with games and select its executable in General settings. To override this for one title, open that game's settings and choose whether it uses Magpie. Save and launch the game through vnweb to check the result.

## Access vnweb from Another Device on Your Network

In **Settings → General → Server Port**, turn off access for all devices to use the IP allowlist. An empty allowlist limits access to the host device. Turn on access for all devices to use the IP blocklist. An empty blocklist allows every device on the network that can reach the service.

vnweb saves the two lists independently and always allows access from the host device. Both lists accept IP addresses, CIDR ranges, and wildcards such as `192.168.1.*`. After saving, follow any restart prompt, then open the local network address shown in settings from the other device.

## Check for Updates

Open **Settings → About** and select **Check for Updates**. If a newer version is available, open the release page and choose the Windows installer. See [Install the Desktop App](../intro/installation-and-configuration) and [Backup and Restore](./save-backup) for reinstalling or moving your library.
