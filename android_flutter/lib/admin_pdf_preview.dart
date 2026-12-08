import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:pdfx/pdfx.dart';

class AdminPdfPreview extends StatefulWidget {
  const AdminPdfPreview({super.key, required this.bytes});
  final Uint8List bytes;

  @override
  State<AdminPdfPreview> createState() => _AdminPdfPreviewState();
}

class _AdminPdfPreviewState extends State<AdminPdfPreview> {
  late final PdfControllerPinch _controller;

  @override
  void initState() {
    super.initState();
    _controller = PdfControllerPinch(document: PdfDocument.openData(widget.bytes));
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => PdfViewPinch(
        controller: _controller,
        builders: PdfViewPinchBuilders<DefaultBuilderOptions>(
          options: const DefaultBuilderOptions(),
          documentLoaderBuilder: (_) => const Center(child: CircularProgressIndicator()),
          pageLoaderBuilder: (_) => const Center(child: CircularProgressIndicator()),
          errorBuilder: (_, error) => Center(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Text('Unable to preview this PDF: $error', textAlign: TextAlign.center),
            ),
          ),
        ),
      );
}
