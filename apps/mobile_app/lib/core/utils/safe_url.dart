import 'package:flutter/foundation.dart';
import 'package:url_launcher/url_launcher.dart';

/// What a link coming from the data (a concert's link, a document's file,
/// a software page) may be: a web page, an e-mail address or a phone number.
/// The app registers no scheme of its own for links.
const Set<String> kLinkSchemes = {'http', 'https', 'mailto', 'tel'};

/// [url] as a [Uri] when it is one of [schemes], null otherwise (empty,
/// malformed, relative, or another scheme). Web links need a host.
Uri? safeUri(String? url, {Set<String> schemes = kLinkSchemes}) {
  final text = url?.trim() ?? '';
  if (text.isEmpty) return null;
  final uri = Uri.tryParse(text);
  if (uri == null || !schemes.contains(uri.scheme.toLowerCase())) return null;
  final isWeb = uri.scheme == 'http' || uri.scheme == 'https';
  if (isWeb && uri.host.isEmpty) return null;
  return uri;
}

/// [url] when the app may download it: an `https` address. Plain `http` is
/// accepted outside release builds only (a local website while developing).
Uri? safeDownloadUri(String? url, {bool release = kReleaseMode}) =>
    safeUri(url, schemes: {'https', if (!release) 'http'});

/// Opens [url] outside the app when [safeUri] accepts it. Returns whether
/// something opened; never throws.
Future<bool> safeLaunchUrl(
  String? url, {
  LaunchMode mode = LaunchMode.externalApplication,
}) async {
  final uri = safeUri(url);
  if (uri == null) return false;
  try {
    return await launchUrl(uri, mode: mode);
  } catch (_) {
    return false;
  }
}
