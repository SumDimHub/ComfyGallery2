use gpui::{
    App, AppContext, Bounds, Context, IntoElement, ParentElement, QuitMode, Render,
    StatefulInteractiveElement, Styled, TaskExt, Window, WindowBounds, WindowOptions,
    div, px, rgb, size,
};
use gpui_platform::application;

#[derive(Clone, Copy, PartialEq, Eq)]
enum MediaFilter {
    All,
    Images,
    Videos,
}

struct GalleryPrototype {
    selected: Option<usize>,
    filter: MediaFilter,
}

impl GalleryPrototype {
    fn set_filter(&mut self, filter: MediaFilter, cx: &mut Context<Self>) {
        self.filter = filter;
        self.selected = None;
        cx.notify();
    }
}

impl Render for GalleryPrototype {
    fn render(&mut self, _window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let selected = self.selected;
        let filter = self.filter;

        let filter_button = |label: &'static str, target: MediaFilter, active: bool| {
            div()
                .id(label)
                .px_3()
                .py_2()
                .rounded_md()
                .bg(if active { rgb(0x315b91) } else { rgb(0x252a33) })
                .text_color(rgb(0xe7edf5))
                .cursor_pointer()
                .on_click(cx.listener(move |this, _, _, cx| this.set_filter(target, cx)))
                .child(label)
        };

        let tiles = (0..120).filter_map(|index| {
            let is_video = index % 5 == 0;
            let visible = match filter {
                MediaFilter::All => true,
                MediaFilter::Images => !is_video,
                MediaFilter::Videos => is_video,
            };
            if !visible {
                return None;
            }

            let is_selected = selected == Some(index);
            let label = if is_video { "VIDEO" } else { "IMAGE" };
            Some(
                div()
                    .id(format!("media-{index}"))
                    .flex()
                    .flex_col()
                    .gap_2()
                    .p_2()
                    .rounded_lg()
                    .border_1()
                    .border_color(if is_selected { rgb(0x67a6f5) } else { rgb(0x303743) })
                    .bg(if is_selected { rgb(0x26364a) } else { rgb(0x1b2028) })
                    .cursor_pointer()
                    .on_click(cx.listener(move |this, _, _, cx| {
                        this.selected = Some(index);
                        cx.notify();
                    }))
                    .child(
                        div()
                            .h(px(112.))
                            .w_full()
                            .rounded_md()
                            .bg(if is_video { rgb(0x303b4b) } else { rgb(0x343b46) })
                            .flex()
                            .justify_center()
                            .items_center()
                            .text_color(rgb(0xaebbd0))
                            .child(if is_video { "▶" } else { "▧" }),
                    )
                    .child(
                        div()
                            .text_sm()
                            .text_color(rgb(0xe7edf5))
                            .child(format!("{label}_{:04}.{}", index + 1, if is_video { "mp4" } else { "png" })),
                    )
                    .child(
                        div()
                            .text_xs()
                            .text_color(rgb(0x8793a4))
                            .child(if is_video { "Video · sample fixture" } else { "Image · sample fixture" }),
                    ),
            )
        });

        let selected_text = selected
            .map(|index| format!("{}_{:04}.{}", if index % 5 == 0 { "VIDEO" } else { "IMAGE" }, index + 1, if index % 5 == 0 { "mp4" } else { "png" }))
            .unwrap_or_else(|| "Select an item to inspect its details.".to_string());

        div()
            .size_full()
            .flex()
            .flex_col()
            .bg(rgb(0x11151b))
            .text_color(rgb(0xe7edf5))
            .child(
                div()
                    .h(px(58.))
                    .flex_none()
                    .flex()
                    .items_center()
                    .justify_between()
                    .px_5()
                    .border_b_1()
                    .border_color(rgb(0x2a303a))
                    .child(
                        div()
                            .flex()
                            .items_center()
                            .gap_3()
                            .child(div().text_lg().font_semibold().child("ComfyGallery"))
                            .child(div().text_xs().text_color(rgb(0x8793a4)).child("NATIVE RUST EXPERIMENT")),
                    )
                    .child(div().text_sm().text_color(rgb(0x8793a4)).child("Read-only sample gallery")),
            )
            .child(
                div()
                    .flex()
                    .flex_1()
                    .min_h_0()
                    .child(
                        div()
                            .w(px(190.))
                            .flex_none()
                            .flex()
                            .flex_col()
                            .gap_3()
                            .p_4()
                            .border_r_1()
                            .border_color(rgb(0x2a303a))
                            .child(div().text_xs().text_color(rgb(0x8793a4)).child("LIBRARY"))
                            .child(div().text_sm().child("All media · 120"))
                            .child(div().text_sm().text_color(rgb(0x8793a4)).child("Recent · sample"))
                            .child(div().text_sm().text_color(rgb(0x8793a4)).child("Favorites · sample")),
                    )
                    .child(
                        div()
                            .flex()
                            .flex_col()
                            .flex_1()
                            .min_w_0()
                            .min_h_0()
                            .child(
                                div()
                                    .h(px(58.))
                                    .flex_none()
                                    .flex()
                                    .items_center()
                                    .gap_2()
                                    .px_4()
                                    .border_b_1()
                                    .border_color(rgb(0x2a303a))
                                    .child(filter_button("All", MediaFilter::All, filter == MediaFilter::All))
                                    .child(filter_button("Images", MediaFilter::Images, filter == MediaFilter::Images))
                                    .child(filter_button("Videos", MediaFilter::Videos, filter == MediaFilter::Videos))
                                    .child(div().flex_1())
                                    .child(div().text_xs().text_color(rgb(0x8793a4)).child("Synthetic benchmark tiles")),
                            )
                            .child(
                                div()
                                    .id("gallery-scroll")
                                    .flex_1()
                                    .min_h_0()
                                    .p_4()
                                    .overflow_scroll()
                                    .child(div().grid().grid_cols(4).gap_3().children(tiles)),
                            ),
                    )
                    .child(
                        div()
                            .w(px(230.))
                            .flex_none()
                            .flex()
                            .flex_col()
                            .gap_3()
                            .p_4()
                            .border_l_1()
                            .border_color(rgb(0x2a303a))
                            .child(div().text_xs().text_color(rgb(0x8793a4)).child("INSPECTOR"))
                            .child(div().text_sm().font_medium().child("Selection"))
                            .child(div().text_sm().text_color(rgb(0xaebbd0)).child(selected_text))
                            .child(div().text_xs().text_color(rgb(0x8793a4)).child("Metadata and preview loading will be added after the UI benchmark baseline.")),
                    ),
            )
            .child(
                div()
                    .h(px(28.))
                    .flex_none()
                    .flex()
                    .items_center()
                    .px_4()
                    .border_t_1()
                    .border_color(rgb(0x2a303a))
                    .text_xs()
                    .text_color(rgb(0x718096))
                    .child("Prototype only · No filesystem access · No media is decoded"),
            )
    }
}

fn main() {
    application()
        .with_quit_mode(QuitMode::LastWindowClosed)
        .run(|cx: &mut App| {
            let bounds = Bounds::centered(None, size(px(1440.), px(900.)), cx);
            cx.open_window(
                WindowOptions {
                    window_bounds: Some(WindowBounds::Windowed(bounds)),
                    ..Default::default()
                },
                |_, cx| {
                    cx.new(|_| GalleryPrototype {
                        selected: None,
                        filter: MediaFilter::All,
                    })
                },
            )
            .detach_and_log_err(cx);
            cx.activate(true);
        });
}
